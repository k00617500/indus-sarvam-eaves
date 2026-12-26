/** The public feed and leaderboard, kept in one private Blob. No passwords, email or addresses are stored. */
import { createHash } from 'node:crypto'
import { BlobNotFoundError, BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { apply, EMPTY_FEED, view, type Action, type Feed } from '../worker/social'

const FILE = 'social/feed.json'
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32)

async function read(): Promise<{ feed: Feed; etag?: string }> {
  try {
    const found = await get(FILE, { access: 'private', useCache: false })
    if (!found?.stream) return { feed: EMPTY_FEED }
    return { feed: JSON.parse(await new Response(found.stream).text()) as Feed, etag: found.blob.etag }
  } catch (e) {
    if (e instanceof BlobNotFoundError) return { feed: EMPTY_FEED }
    throw e
  }
}

async function handle(request: Request) {
  const url = new URL(request.url)
  const origin = request.headers.get('origin')
  if (origin && (URL.canParse(origin) ? new URL(origin).host : '') !== request.headers.get('host') && !LOCAL.test(origin)) return new Response(null, { status: 403 })
  const headers = { 'cache-control': 'no-store', vary: 'Origin', 'access-control-allow-origin': origin ?? url.origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type,x-eaves,x-eaves-account' }
  const fail = (status: number, reason: string) => Response.json({ reason }, { status, headers })
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  const secret = request.headers.get('x-eaves-account') ?? ''
  const owner = /^[a-f0-9]{48}$/.test(secret) ? hash(secret) : ''
  try {
    if (request.method === 'GET') return Response.json(view((await read()).feed, owner), { headers })
    if (request.method !== 'POST' || request.headers.get('x-eaves') !== '1') return fail(405, 'method')
    if (!/^[a-f0-9]{48}$/.test(secret)) return fail(401, 'account')
    if (!(Number(request.headers.get('content-length')) <= 4000)) return fail(413, 'size')
    const action = await request.json() as Action
    const visitor = hash((process.env.BLOB_STORE_ID ?? '') + (request.headers.get('x-real-ip') ?? 'local'))
    for (let attempt = 0; attempt < 6; attempt++) {
      const { feed, etag } = await read()
      const next = apply(feed, action, owner, visitor, Date.now())
      if (typeof next === 'string') return fail(next === 'minute' || next === 'day' ? 429 : 400, next)
      if (next === feed) return Response.json(view(feed, owner), { headers })
      try {
        await put(FILE, JSON.stringify(next), { access: 'private', contentType: 'application/json', ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}) })
        return Response.json(view(next, owner), { headers })
      } catch (e) {
        if (etag ? !(e instanceof BlobPreconditionFailedError) : attempt > 1) throw e
        await new Promise(r => setTimeout(r, 40 + Math.random() * 150))
      }
    }
    return fail(503, 'busy')
  } catch { return fail(503, 'unavailable') }
}

export const GET = handle
export const POST = handle
export const OPTIONS = handle
