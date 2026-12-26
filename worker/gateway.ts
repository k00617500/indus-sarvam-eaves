import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { nameOf } from '../src/core/languages'
import { isExtra } from '../src/core/languages'
import { canVoice } from '../src/core/support'
import { agreed, CONSENT_SECONDS } from '../src/core/consent'
import { kindOf } from '../src/core/voices'
import { hasGemini, hear, see, speak } from './gemini'
import { requestFor } from './policy'
import { cutWav } from './wav'
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

/** Google's free plan may not serve people in the European Economic Area, Switzerland or the United Kingdom. GEMINI_PAID=1 says the key is on a paid plan. */
const EUROPE = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH GB GP MQ GF RE YT MF AX'.split(' '))
const googleFor = (request: Request) => hasGemini() && (process.env.GEMINI_PAID === '1' || !EUROPE.has(request.headers.get('x-vercel-ip-country') ?? ''))

/** One recording, up to two minutes. Sarvam takes 30 seconds at a time, so longer WAV clips are cut here. */
async function clipOf(request: Request) {
  const data = await request.formData()
  const file = data.get('file'), lang = String(data.get('language_code') ?? 'unknown')
  const type = file instanceof File ? file.type.split(';')[0]! : ''
  if (!(file instanceof File) || !file.size || file.size > 4_000_000 || !/^audio\/(wav|webm|mp4)$/.test(type)) return
  if (!(lang === 'unknown' || nameOf(lang))) return
  const bytes = new Uint8Array(await file.arrayBuffer())
  const parts = type === 'audio/wav' ? cutWav(bytes, 28) : [bytes]
  return parts?.length ? { bytes, type, lang, parts } : undefined
}
type Clip = NonNullable<Awaited<ReturnType<typeof clipOf>>>
/** Sarvam writes English as en-IN. */
const speaks = (lang: string) => lang === 'en-IN' || canVoice(lang)
const sarvamHears = (lang: string) => lang === 'unknown' || lang === 'en-IN' || canVoice(lang) || isExtra(lang)
async function saaras(clip: Clip, key: string) {
  const heard = await Promise.all(clip.parts.map(async part => {
    const body = new FormData()
    body.set('file', new Blob([part as BlobPart], { type: clip.type }), 'clip.' + clip.type.split('/')[1])
    body.set('mode', 'transcribe'); body.set('model', 'saaras:v4'); body.set('language_code', clip.lang === 'en' ? 'en-IN' : clip.lang)
    const r = await fetch('https://api.sarvam.ai/speech-to-text', { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(40_000), headers: { 'api-subscription-key': key }, body })
    if (!r.ok) throw new Error('speech ' + r.status)
    return r.json() as Promise<{ transcript: string; language_code: string | null; language_probability?: number }>
  }))
  const main = [...heard].sort((a, b) => b.transcript.length - a.transcript.length)[0]!
  return { transcript: heard.map(h => h.transcript.trim()).filter(Boolean).join(' '), code: main.language_code ?? '', sure: main.language_probability ?? .5 }
}
const base64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64')
/** Both services listen at once. One failing is fine, because the other still answers. */
async function listen(clip: Clip, key: string | undefined, google: boolean) {
  const [sarvam, gemini] = await Promise.all([
    key && sarvamHears(clip.lang) ? saaras(clip, key).catch(() => null) : null,
    google ? hear(base64(clip.bytes), clip.type, clip.lang === 'unknown' ? '' : nameOf(clip.lang)!).catch(() => null) : null,
  ])
  if (!sarvam && !gemini) throw new Error('nobody heard')
  return { sarvam, gemini }
}

/**
 * A voice may be copied only by its owner. The spoken permission is itself the sample, so the voice that agrees is the voice that is copied.
 * Saaras writes the recording down, the words are compared with the sentence, and only then is a pass made for that exact recording.
 * The pass is signed with a server key, so it cannot be made or moved to another recording from outside.
 */
const PASS_DAYS = 7
const secret = () => process.env.SARVAM_KEY || process.env.SARVAM_VOICE_KEY || process.env.SARVAM_API_KEY || ''
const sign = (sample: string, until: number) => createHmac('sha256', 'voice pass 2:' + secret()).update(until + ':' + createHash('sha256').update(sample).digest('hex')).digest('hex')
export const passFor = (sample: string, now = Date.now()) => { const until = now + PASS_DAYS * 86_400_000; return until + '.' + sign(sample, until) }
export function allowed(sample: string, pass: string | undefined, now = Date.now()) {
  const [, until, mark] = /^(\d{13})\.([a-f0-9]{64})$/.exec(pass ?? '') ?? []
  return !!secret() && !!until && !!mark && +until > now && timingSafeEqual(Buffer.from(mark), Buffer.from(sign(sample, +until)))
}
/** One recording of up to 30 seconds with nothing added after the sound. */
const plainWav = (b: Buffer) => cutWav(b, CONSENT_SECONDS)?.length === 1 && b.readUInt32LE(40) === b.length - 44
const WAV = /^UklGR[A-Za-z0-9+/]+=*$/
/** Speech in the person's own voice, by Sarvam voice cloning. The sample comes from their device each time and is not kept here. */
async function ownVoice(d: Record<string, string>, key: string) {
  const body = new FormData()
  body.set('ref_audio', new Blob([Buffer.from(d.sample!, 'base64')], { type: 'audio/wav' }), 'voice.wav')
  body.set('text', d.input!); body.set('language_code', d.to === 'en' ? 'en-IN' : d.to!); body.set('output_audio_codec', 'wav'); body.set('remove_background_noise', 'true')
  const r = await fetch('https://api.sarvam.ai/voices/clone', { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(50_000), headers: { 'api-subscription-key': key }, body })
  if (!r.ok) throw new Error('voice ' + r.status)
  const out = await r.json() as { audio_b64?: string; audio?: string }
  if (!(out.audio_b64 ?? out.audio)) throw new Error('voice empty')
  return { audio: out.audio_b64 ?? out.audio, by: 'sarvam' }
}
const CLONES = new Set(['as-IN', 'bn-IN', 'en-IN', 'gu-IN', 'hi-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN', 'en'])
/** Sarvam Dictate: up to 30 seconds of speech as clean text, for the assistant and for writing posts. */
async function dictate(clip: Clip, key: string) {
  const body = new FormData()
  body.set('file', new Blob([clip.bytes as BlobPart], { type: clip.type }), 'clip.' + clip.type.split('/')[1])
  body.set('language_code', 'auto'); body.set('mode', 'transcribe')
  const r = await fetch('https://api.sarvam.ai/v2/dictate', { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(40_000), headers: { 'api-subscription-key': key }, body })
  if (!r.ok) throw new Error('dictate ' + r.status)
  const out = await r.json() as { text?: string; transcript?: string }
  return { text: String(out.text || out.transcript || '').slice(0, 1000), by: 'sarvam' }
}

/** Each kind of work can have its own Sarvam key. Whatever is not set uses SARVAM_KEY. */
const keyFor = (path: string) => (({
  '/scan': process.env.SARVAM_OCR_KEY, '/document': process.env.SARVAM_OCR_KEY,
  '/see': process.env.SARVAM_OCR_KEY, '/hear': process.env.SARVAM_VOICE_KEY, '/my-voice': process.env.SARVAM_VOICE_KEY, '/enrol': process.env.SARVAM_VOICE_KEY, '/dictate': process.env.SARVAM_VOICE_KEY,
  '/assist': process.env.SARVAM_LLM_KEY,
  '/terms': process.env.SARVAM_LLM_KEY, '/world': process.env.SARVAM_LLM_KEY, '/decide': process.env.SARVAM_LLM_KEY,
  '/speech-to-text': process.env.SARVAM_VOICE_KEY, '/text-to-speech': process.env.SARVAM_VOICE_KEY,
} as Record<string, string | undefined>)[path] || process.env.SARVAM_KEY || process.env.SARVAM_API_KEY)

/** Reads the JSON a language model was asked for, or fails if it is not what the task needs. */
async function answer(path: string, reply: Response) {
  if (!reply.ok) throw new Error('model ' + reply.status)
  const json = await reply.json() as { choices: { message: { content: string } }[] }
  const out = JSON.parse(json.choices[0]!.message.content.replace(/^\s*```(?:json)?|```\s*$/gi, ''))
  const good = path === '/scan' ? typeof out?.text === 'string' : path === '/terms' ? Array.isArray(out?.terms) : path === '/assist' ? typeof out?.reply === 'string' && typeof out?.action === 'string' && typeof out?.value === 'string' : typeof out?.translation === 'string'
  if (!good) throw new Error('model shape')
  return out as Record<string, unknown>
}
const chat = (url: string, headers: Record<string, string>, body: unknown, ms: number) => fetch(url, {
  method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(ms), headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body),
})
/** Sarvam goes first for Indian languages, and Gemini for the rest. If the first one fails, the other is asked the same thing. */
async function think(path: string, body: Record<string, unknown>, key: string | undefined, geminiFirst: boolean, google: boolean) {
  const backup = google ? process.env.GEMINI_KEY : undefined
  const gemini = async () => {
    const again = { ...body, model: 'gemini-3.5-flash-lite', reasoning_effort: 'low', max_tokens: 4000 }
    const once = async () => ({ ...await answer(path, await chat('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', { authorization: 'Bearer ' + backup }, again, 12_000)), by: 'gemini' })
    // One more try, because a busy model or a badly formed answer is usually fine the second time.
    return once().catch(once)
  }
  if (backup && (geminiFirst || !key)) try { return await gemini() } catch (e) { if (!key) throw e }
  try {
    return { ...await answer(path, await chat('https://api.sarvam.ai/v2/chat/completions', { 'api-subscription-key': key! }, body, backup ? 28_000 : 45_000)), by: 'sarvam' }
  } catch (e) {
    if (!backup || geminiFirst) throw e
    return gemini()
  }
}

/** Gemini marks every block of text. Without it, Sarvam reads the main sign only. */
async function look(data: Record<string, string>, sign: Record<string, unknown>, key: string | undefined, google: boolean) {
  if (google) try { return { ...await see(data.input!.slice(data.input!.indexOf(',') + 1), data.to || 'en'), by: 'gemini' } } catch (e) { if (!key) throw e }
  const one = await answer('/scan', await chat('https://api.sarvam.ai/v2/chat/completions', { 'api-subscription-key': key! }, sign, 28_000)) as { text: string; language?: string; clear?: boolean; box?: number[] }
  const box = Array.isArray(one.box) && one.box.length === 4 && one.box.every(v => Number.isFinite(v) && v >= 0 && v <= 1) ? one.box : null
  return { about: '', by: 'sarvam', regions: one.text.trim() ? [{ box, text: one.text.slice(0, 1000), code: one.language ?? 'und', confidence: null, clear: one.clear === true, translation: '' }] : [] }
}

const DOC = 'https://api.sarvam.ai/doc-ai/v1/job/'
/** Document AI works as a job: send the page, wait for it here, and give back only the words. */
async function readPage(input: string, key: string) {
  const headers = { 'api-subscription-key': key }, until = Date.now() + 52_000
  const body = new FormData()
  body.set('file', new Blob([Buffer.from(input.slice(input.indexOf(',') + 1), 'base64')], { type: 'image/jpeg' }), 'page.jpg')
  body.set('output_format', 'md')
  const ask = async (path: string, init?: RequestInit) => {
    const r = await fetch(DOC + path, { redirect: 'manual', // One deadline for the whole job, so it always ends before Vercel stops the function at 60 seconds.
      signal: AbortSignal.timeout(Math.max(1, Math.min(20_000, until - Date.now()))), headers, ...init })
    if (!r.ok) throw new Error('document ' + r.status)
    return r.json()
  }
  const { job_id: id } = await ask('parse', { method: 'POST', body }) as { job_id: string }
  if (!/^[\w-]{4,80}$/.test(id)) throw new Error('document id')
  for (;;) {
    await new Promise(r => setTimeout(r, 1500))
    const { status } = await ask(id + '/status') as { status: string }
    if (status === 'completed' || status === 'partially_completed') break
    if (['failed', 'rejected'].includes(status) || Date.now() > until) throw new Error('document ' + status)
  }
  const out = await ask(id + '/results') as { documents: { language?: string; pages: { blocks: { text?: string; reading_order: number }[] }[] }[] }
  const text = out.documents.flatMap(d => d.pages.flatMap(p => [...p.blocks].sort((a, b) => a.reading_order - b.reading_order).map(b => (b.text ?? '').replace(/<\/t[dh]>/g, ' ').replace(/<\/tr>/g, '\n').replace(/<[^>]*>/g, '').replace(/[ \t]{2,}/g, ' ').trim()))).filter(Boolean).join('\n')
  return { text: text.slice(0, 1000), language: out.documents[0]?.language ?? 'und', clear: !!text }
}

export async function handle(request: Request, take: (visitor: string, units?: number) =>Promise<'ok'|'day'|'minute'>) {
  const url = new URL(request.url)
  const path = '/' + (url.searchParams.get('path') ?? '')
  const origin = request.headers.get('origin')
  const own = !origin || (URL.canParse(origin) ? new URL(origin).host : '') === request.headers.get('host') || LOCAL.test(origin)
  if (!own) return new Response(null, { status: 403 })
  const headers: Record<string, string> = { 'cache-control': 'no-store', vary: 'Origin', 'access-control-allow-origin': origin ?? url.origin,
    'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type,x-eaves' }
  const fail = (status: number, reason: string) => Response.json({ reason }, { status, headers })
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (request.method !== 'POST' || request.headers.get('x-eaves') !== '1') return fail(405, 'method')
  const key = keyFor(path)
  const google = googleFor(request)
  if (!key && !google) return fail(503, hasGemini() ? 'region' : 'configuration')
  const audio = path === '/hear' || path === '/dictate', voice = path === '/my-voice' || path === '/enrol'
  const length = Number(request.headers.get('content-length'))
  if (!(length > 0 && length <= (audio || voice ? 4_200_000 : ['/scan', '/document', '/see'].includes(path) ? 1_910_000 : 16_000))) return fail(413, 'size')
  let task: { path: string; body: unknown } | undefined, clip: Clip | undefined, data: Record<string, string> = {}
  try {
    if (audio) clip = await clipOf(request)
    else {
      data = await request.json() as Record<string, string>
      if (['input', 'from', 'to', 'sample', 'pass', 'voice'].some(k => k in data && typeof data[k] !== 'string')) return fail(400, 'input')
      if (voice) {
        const w = data.sample
        if (w && w.length <= 2_000_000 && WAV.test(w) && plainWav(Buffer.from(w, 'base64')) && (path === '/enrol' || (data.input?.trim() && data.input.length <= 1000 && CLONES.has(data.to ?? '')))) task = { path, body: data }
      } else if (path === '/text-to-speech' && data.to && !speaks(data.to) && nameOf(data.to)) {
        if (data.input?.trim() && data.input.length <= 1000) task = { path, body: data }
      } else {
        // Photos of pages and scenes go through the same picture check as a sign.
        task = requestFor(path === '/document' || path === '/see' ? '/scan' : path, data)
        if (task && path === '/document') task = { path, body: data.input }
        if (task && path === '/see') task = { path, body: task.body }
      }
    }
  } catch { return fail(400, 'input') }
  if (!task && !clip) return fail(400, 'input')
  if (path === '/my-voice' && !allowed(data.sample!, data.pass)) return fail(403, 'consent')
  if (path === '/dictate' && !key) return fail(503, 'configuration')
  if (path === '/dictate' && clip && clip.parts.length > 1) return fail(413, 'size')
  if (clip && path === '/hear' && !google && hasGemini() && !(key && sarvamHears(clip.lang))) return fail(503, 'region')
  const ip = request.headers.get('x-real-ip') ?? 'local'
  const visitor = createHash('sha256').update((process.env.SARVAM_KEY || process.env.SARVAM_API_KEY || key || 'eaves') + ':' + ip).digest('hex').slice(0, 32)
  try {
    const quota = await take(visitor, path === '/dictate' ? 1 : clip ? (key && sarvamHears(clip.lang) ? clip.parts.length : 0) + Number(google) || 1 : 1)
    if (quota !== 'ok') return fail(429, quota)
  } catch { return fail(503, 'counter') }
  try {
    if (clip && path === '/dictate') return Response.json(await dictate(clip, key!), { headers })
    if (clip) return Response.json(await listen(clip, key, google), { headers })
    if (!task) return fail(400, 'input')
    if (path === '/enrol') {
      if (!key) return fail(503, 'configuration')
      const bytes = new Uint8Array(Buffer.from(data.sample!, 'base64'))
      const { transcript } = await saaras({ bytes, type: 'audio/wav', lang: 'en', parts: [bytes] }, key)
      return agreed(transcript) ? Response.json({ pass: passFor(data.sample!) }, { headers }) : fail(422, 'words')
    }
    if (path === '/my-voice') return key ? Response.json(await ownVoice(data, key), { headers }) : fail(503, 'configuration')
    if (path === '/see') return Response.json(await look(data, task.body as Record<string, unknown>, key, google), { headers })
    if (path === '/text-to-speech' && !speaks(data.to!)) return google ? Response.json({ audios: [await speak(data.input!, data.to!, kindOf(data.voice) === 'man' ? 'Charon' : 'Kore')], by: 'gemini' }, { headers }) : fail(503, hasGemini() ? 'region' : 'configuration')
    if (task.path === '/v2/chat/completions') return Response.json(await think(path, task.body as Record<string, unknown>, key, path === '/world' && !(sarvamHears(data.from!) && sarvamHears(data.to!)), google && path !== '/assist'), { headers })
    if (!key) return fail(503, 'configuration')
    if (path === '/document') return Response.json(await readPage(task.body as string, key), { headers })
    const upstream = await fetch('https://api.sarvam.ai' + task.path, {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(45_000),
      headers: { 'api-subscription-key': key, 'content-type': 'application/json' }, body: JSON.stringify(task.body),
    })
    if (!upstream.ok) return fail(upstream.status >= 400 ? upstream.status : 502, 'provider')
    return new Response(upstream.body, { headers: { ...headers, 'content-type': 'application/json' } })
  } catch { return fail(502, 'provider') }
}
