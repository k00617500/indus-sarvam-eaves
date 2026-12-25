/**
 * The only server eaves has: it adds the Sarvam key, which never reaches the browser,
 * and it stops at a daily total and a per-visitor rate. It stores counters, never clips or text.
 */
const API = 'https://api.sarvam.ai'
const PATHS = new Set(['/speech-to-text', '/translate', '/transliterate', '/text-to-speech', '/v1/chat/completions', '/v2/chat/completions'])
const MAX_BYTES = 5 * 1024 * 1024
export const PER_DAY = 100
export const PER_MINUTE = 10

/** One object counts for everyone, so two visitors cannot both take the last call. */
export class Quota {
  constructor(state) { this.state = state; this.recent = new Map() }
  async fetch(request) {
    const who = new URL(request.url).searchParams.get('who') ?? 'unknown'
    const now = Date.now()
    const times = (this.recent.get(who) ?? []).filter(t => now - t < 60_000)
    if (times.length >= PER_MINUTE) return Response.json({ ok: false, why: 'minute' })
    const day = new Date(now).toISOString().slice(0, 10)
    const saved = await this.state.storage.get('count')
    const used = saved?.day === day ? saved.used : 0
    if (used >= PER_DAY) return Response.json({ ok: false, why: 'day' })
    await this.state.storage.put('count', { day, used: used + 1 })
    this.recent.set(who, [...times, now])
    return Response.json({ ok: true, left: PER_DAY - used - 1 })
  }
}

/** The app itself, plus the local preview. A browser cannot forge Origin; the limits cover everything else. */
const allowed = (origin, url) => origin === url.origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

const reply = (status, message, headers) => Response.json({ error: { message } }, { status, headers })

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/sarvam/')) return env.ASSETS.fetch(request)
    const origin = request.headers.get('origin') ?? ''
    if (!allowed(origin, url)) return reply(403, 'This address may not use the shared Sarvam access.')
    const cors = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST', vary: 'origin' }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    const path = url.pathname.slice('/api/sarvam'.length)
    if (request.method !== 'POST' || !PATHS.has(path)) return reply(404, 'Not found.', cors)
    if (!env.SARVAM_API_KEY) return reply(503, 'Shared Sarvam access is not set up yet.', cors)

    let body = await request.arrayBuffer()
    if (body.byteLength > MAX_BYTES) return reply(413, 'That clip or text is too large.', cors)
    const type = request.headers.get('content-type') ?? 'application/json'
    if (path.endsWith('/chat/completions')) {
      // The model and the answer length are fixed here, so a caller cannot make a call cost more.
      let asked
      try { asked = JSON.parse(new TextDecoder().decode(body)) } catch { return reply(400, 'Unreadable request.', cors) }
      body = JSON.stringify({ ...asked, model: 'sarvam-105b', n: 1, stream: false, max_tokens: Math.min(Number(asked.max_tokens) || 1500, 1500) })
    }

    const quota = env.QUOTA.get(env.QUOTA.idFromName('all'))
    const who = request.headers.get('cf-connecting-ip') ?? 'local'
    const turn = await quota.fetch('https://quota/?who=' + encodeURIComponent(who)).then(r => r.json())
    if (!turn.ok) return reply(429, turn.why === 'day'
      ? "Today's shared Sarvam calls are used up. They return at midnight UTC."
      : 'Too many requests. Wait a minute and try again.', cors)

    const res = await fetch(API + path, { method: 'POST', headers: { 'api-subscription-key': env.SARVAM_API_KEY, 'content-type': type }, body })
    return new Response(res.body, { status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') ?? 'application/json', 'x-calls-left': String(turn.left), 'cache-control': 'no-store' } })
  },
}
