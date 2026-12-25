/**
 * The only server eaves has. It adds the Sarvam key, which never reaches the browser, and stops at
 * 100 calls a day in total and 10 a minute per visitor. It stores counters, never clips or text.
 */
import { createHash } from 'node:crypto'
import { BlobNotFoundError, BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { nameOf } from '../src/core/languages'
import { requestFor, reserve, type Counter } from '../worker/policy'

export const config = { maxDuration: 60 }
const COUNTER = 'quota/counter.json'
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

async function read(): Promise<{ state: Counter | null; etag?: string }> {
  try {
    const found = await get(COUNTER, { access: 'private', useCache: false })
    if (!found?.stream) return { state: null }
    return { state: JSON.parse(await new Response(found.stream).text()) as Counter, etag: found.blob.etag }
  } catch (e) {
    if (e instanceof BlobNotFoundError) return { state: null }
    throw e
  }
}

/** The write only succeeds if nobody else counted in between, so two visitors cannot share the last call. */
async function take(visitor: string): Promise<'ok' | 'day' | 'minute'> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { state, etag } = await read()
    const next = reserve(state, Date.now(), visitor)
    if (typeof next === 'string') return next as 'day' | 'minute'
    try {
      await put(COUNTER, JSON.stringify(next), { access: 'private', contentType: 'application/json', ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}) })
      return 'ok'
    } catch (e) {
      // Only a lost race is retried. A first write has no tag, so it fails differently.
      if (etag && !(e instanceof BlobPreconditionFailedError)) throw e
      if (!etag && attempt > 1) throw e
      await new Promise(r => setTimeout(r, 40 + Math.random() * 120))
    }
  }
  // Could not count it, so it is not spent.
  return 'minute'
}

async function speech(request: Request) {
  const data = await request.formData()
  const file = data.get('file'), mode = String(data.get('mode')), lang = String(data.get('language_code'))
  const type = file instanceof File ? file.type.split(';')[0]! : ''
  if (!(file instanceof File) || !file.size || file.size > 1_100_000 || !/^audio\/(wav|webm|mp4)$/.test(type)) return
  if (!['translate', 'transcribe'].includes(mode) || !(lang === 'unknown' || nameOf(lang))) return
  const body = new FormData()
  body.set('file', new Blob([await file.arrayBuffer()], { type }), 'clip.' + type.split('/')[1])
  body.set('mode', mode)
  body.set('model', 'saaras:v4')
  body.set('language_code', lang)
  return { path: '/speech-to-text', body }
}

/** Each kind of work can have its own Sarvam key. Whatever is not set uses SARVAM_KEY. */
const keyFor = (path: string) => (({
  '/scan': process.env.SARVAM_OCR_KEY, '/document': process.env.SARVAM_OCR_KEY,
  '/terms': process.env.SARVAM_LLM_KEY, '/world': process.env.SARVAM_LLM_KEY, '/decide': process.env.SARVAM_LLM_KEY,
  '/speech-to-text': process.env.SARVAM_VOICE_KEY, '/text-to-speech': process.env.SARVAM_VOICE_KEY,
} as Record<string, string | undefined>)[path] || process.env.SARVAM_KEY)

/** Reads the JSON a language model was asked for, or fails if it is not what the task needs. */
async function answer(path: string, reply: Response) {
  if (!reply.ok) throw new Error('model ' + reply.status)
  const json = await reply.json() as { choices: { message: { content: string } }[] }
  const out = JSON.parse(json.choices[0]!.message.content.replace(/^\s*```(?:json)?|```\s*$/gi, ''))
  const good = path === '/scan' ? typeof out?.text === 'string' : path === '/terms' ? Array.isArray(out?.terms) : typeof out?.translation === 'string'
  if (!good) throw new Error('model shape')
  return out as Record<string, unknown>
}
const chat = (url: string, headers: Record<string, string>, body: unknown, ms: number) => fetch(url, {
  method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(ms), headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body),
})
/** Sarvam always goes first. Gemini is asked the same thing only when Sarvam fails, and only if its key is set. */
async function think(path: string, body: Record<string, unknown>, key: string) {
  const backup = process.env.GEMINI_KEY
  try {
    return { ...await answer(path, await chat('https://api.sarvam.ai/v2/chat/completions', { 'api-subscription-key': key }, body, backup ? 28_000 : 45_000)), by: 'sarvam' }
  } catch (e) {
    if (!backup) throw e
    const again = { ...body, model: 'gemini-3.5-flash-lite', reasoning_effort: 'low', max_tokens: 4000 }
    const ask = async () => ({ ...await answer(path, await chat('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', { authorization: 'Bearer ' + backup }, again, 12_000)), by: 'gemini' })
    // One more try, because a busy model or a badly formed answer is usually fine the second time.
    return ask().catch(ask)
  }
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

async function handle(request: Request) {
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
  if (!key) return fail(503, 'configuration')
  const audio = path === '/speech-to-text'
  const length = Number(request.headers.get('content-length'))
  if (!(length > 0 && length <= (audio ? 1_110_000 : path === '/scan' || path === '/document' ? 1_910_000 : 16_000))) return fail(413, 'size')
  let task: { path: string; body: unknown } | undefined
  try {
    if (audio) task = await speech(request)
    else {
      const data = await request.json() as Record<string, string>
      if (['input', 'from', 'to'].some(k => k in data && typeof data[k] !== 'string')) return fail(400, 'input')
      // A page goes through the same picture check as a sign.
      task = requestFor(path === '/document' ? '/scan' : path, data)
      if (task && path === '/document') task = { path, body: data.input }
    }
  } catch { return fail(400, 'input') }
  if (!task) return fail(400, 'input')
  const ip = request.headers.get('x-real-ip') ?? 'local'
  const visitor = createHash('sha256').update((process.env.SARVAM_KEY ?? key) + ':' + ip).digest('hex').slice(0, 32)
  try {
    const quota = await take(visitor)
    if (quota !== 'ok') return fail(429, quota)
  } catch { return fail(503, 'counter') }
  try {
    if (path === '/document') return Response.json(await readPage(task.body as string, key), { headers })
    if (task.path === '/v2/chat/completions') return Response.json(await think(path, task.body as Record<string, unknown>, key), { headers })
    const upstream = await fetch('https://api.sarvam.ai' + task.path, {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(45_000),
      headers: { 'api-subscription-key': key, ...(audio ? {} : { 'content-type': 'application/json' }) },
      body: audio ? task.body as FormData : JSON.stringify(task.body),
    })
    if (!upstream.ok) return fail(upstream.status >= 400 ? upstream.status : 502, 'provider')
    return new Response(upstream.body, { headers: { ...headers, 'content-type': 'application/json' } })
  } catch { return fail(502, 'provider') }
}

export const POST = handle
export const OPTIONS = handle
