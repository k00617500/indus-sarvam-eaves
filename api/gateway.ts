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
  const key = process.env.SARVAM_KEY
  if (!key) return fail(503, 'configuration')
  const audio = path === '/speech-to-text'
  const length = Number(request.headers.get('content-length'))
  if (!(length > 0 && length <= (audio ? 1_110_000 : path === '/scan' ? 1_910_000 : 16_000))) return fail(413, 'size')
  let task: { path: string; body: unknown } | undefined
  try {
    if (audio) task = await speech(request)
    else {
      const data = await request.json() as Record<string, string>
      if (['input', 'from', 'to'].some(k => k in data && typeof data[k] !== 'string')) return fail(400, 'input')
      task = requestFor(path, data)
    }
  } catch { return fail(400, 'input') }
  if (!task) return fail(400, 'input')
  const ip = request.headers.get('x-real-ip') ?? 'local'
  const visitor = createHash('sha256').update(key + ':' + ip).digest('hex').slice(0, 32)
  try {
    const quota = await take(visitor)
    if (quota !== 'ok') return fail(429, quota)
  } catch { return fail(503, 'counter') }
  try {
    const upstream = await fetch('https://api.sarvam.ai' + task.path, {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(45_000),
      headers: { 'api-subscription-key': key, ...(audio ? {} : { 'content-type': 'application/json' }) },
      body: audio ? task.body as FormData : JSON.stringify(task.body),
    })
    if (!upstream.ok) return fail(upstream.status >= 400 ? upstream.status : 502, 'provider')
    if (task.path === '/v2/chat/completions') {
      const json = await upstream.json() as { choices: { message: { content: string } }[] }
      const out = JSON.parse(json.choices[0]!.message.content.replace(/^\s*```(?:json)?|```\s*$/gi, ''))
      const good = path === '/scan' ? typeof out?.text === 'string' : path === '/terms' ? Array.isArray(out?.terms) : typeof out?.translation === 'string'
      return good ? Response.json(out, { headers }) : fail(502, 'provider')
    }
    return new Response(upstream.body, { headers: { ...headers, 'content-type': 'application/json' } })
  } catch { return fail(502, 'provider') }
}

export const POST = handle
export const OPTIONS = handle
