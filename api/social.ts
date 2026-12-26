/** The public feed and leaderboard, and friends with their messages, kept in two private files. No passwords, email or addresses are stored. */
import { createHash } from 'node:crypto'
import { apply, EMPTY_FEED, view, type Action } from '../worker/social'
import { store } from '../worker/store'
import { here } from '../worker/live'
import { applyTalk, EMPTY_TALK, renameTalk, viewRooms, viewTalk, type TalkAction } from '../worker/talk'

const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32)
/** How one person is named to another: different for every reader, and useless to anyone else. */
const tag = (viewer: string, other: string) => hash('friend:' + viewer + ':' + other)
const feeds = store('social/feed.json', EMPTY_FEED), talks = store('social/talk.json', EMPTY_TALK)

async function handle(request: Request) {
  const url = new URL(request.url), rooms = url.searchParams.get('with') === 'rooms', talking = rooms || url.searchParams.get('with') === 'friends'
  const shown = rooms ? viewRooms : viewTalk
  const origin = request.headers.get('origin')
  if (origin && (URL.canParse(origin) ? new URL(origin).host : '') !== request.headers.get('host') && !LOCAL.test(origin)) return new Response(null, { status: 403 })
  const headers = { 'cache-control': 'no-store', vary: 'Origin', 'access-control-allow-origin': origin ?? url.origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type,x-eaves,x-eaves-account' }
  const fail = (status: number, reason: string) => Response.json({ reason }, { status, headers })
  const refuse = (reason: string) => fail(reason === 'minute' || reason === 'day' ? 429 : 400, reason)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  // A count of open tabs. Nothing is stored, so another server instance counts its own.
  if (url.searchParams.get('with') === 'live') return Response.json({ here: here(url.searchParams.get('id') ?? '') }, { headers })
  const secret = request.headers.get('x-eaves-account') ?? ''
  const owner = secret ? hash(secret) : ''
  /** The feed without the people this person blocked, whatever they call themselves now. */
  const seen = async () => view(await feeds.read(), owner, Date.now(), owner ? (await talks.read()).people[owner]?.blocked ?? [] : [])
  try {
    // Public rooms can be read without an account.
    if (talking && !(rooms && request.method === 'GET') && !/^[a-f0-9]{48}$/.test(secret)) return fail(401, 'account')
    if (request.method === 'GET') return Response.json(talking ? shown(await talks.read(), owner, Date.now(), tag) : await seen(), { headers })
    if (request.method !== 'POST' || request.headers.get('x-eaves') !== '1') return fail(405, 'method')
    if (!/^[a-f0-9]{48}$/.test(secret)) return fail(401, 'account')
    if (!(Number(request.headers.get('content-length')) <= 4000)) return fail(413, 'size')
    const action = await request.json() as Action & TalkAction
    const visitor = hash((process.env.BLOB_STORE_ID ?? '') + (request.headers.get('x-real-ip') ?? 'local'))
    if (talking) {
      const feed = await feeds.read(), handle = Object.entries(feed.names).find(([, o]) => o === owner)?.[0] ?? ''
      const out = await talks.change<string>(old => {
        const next = applyTalk(old, action, owner, { handle, face: feed.faces?.[owner] ?? '', from: visitor, tag, find: h => (Object.hasOwn(feed.names, h) ? feed.names[h] : undefined) }, Date.now())
        return typeof next === 'string' ? { result: next } : 'reason' in next ? { next: next.talk, result: next.reason } : { next, result: '' }
      })
      return out ? refuse(out) : Response.json(shown(await talks.read(), owner, Date.now(), tag), { headers })
    }
    // Someone who takes everything down also leaves their friends and messages.
    if (action.type === 'leave') await talks.change(old => { const next = applyTalk(old, { type: 'leave' }, owner, { handle: '', face: '', tag, find: () => undefined }, Date.now()); return typeof next === 'string' || 'reason' in next ? { result: '' } : { next, result: '' } })
    // A block in Friends counts here too.
    const people = ['like', 'repost', 'reply', 'challenge', 'answer'].includes(action.type) ? (await talks.read()).people : {}
    let handle = '', face = '', renamed = false
    const nameIn = (names: Record<string, string>) => Object.keys(names).find(k => names[k] === owner) ?? ''
    const out = await feeds.change<string>(old => {
      const next = apply(old, action, owner, visitor, Date.now(), (by, who) => !!people[by]?.blocked.includes(who))
      if (typeof next === 'string') return { result: next }
      handle = nameIn(next.names); face = next.faces?.[owner] ?? ''; renamed = nameIn(old.names) !== handle || (old.faces?.[owner] ?? '') !== face
      return { next, result: '' }
    })
    if (!out && renamed && handle) await talks.change(old => ({ next: renameTalk(old, owner, handle, face), result: '' })).catch(() => '')
    return out ? refuse(out) : Response.json(await seen(), { headers })
  } catch (e) { return (e as Error).message === 'busy' ? fail(503, 'busy') : fail(503, 'unavailable') }
}

export const GET = handle
export const POST = handle
export const OPTIONS = handle
