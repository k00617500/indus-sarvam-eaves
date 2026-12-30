/** The public feed and leaderboard, and friends with their messages, kept in two private files. No passwords, email or addresses are stored. */
import { createHash, randomUUID } from 'node:crypto'
import { apply, EMPTY_FEED, view, type Action } from '../worker/social'
import { store } from '../worker/store'
import { here } from '../worker/live'
import { applyTalk, clipOf, clipsIn, EMPTY_TALK, renameTalk, searchHandles, viewRooms, viewTalk, type Talk, type TalkAction } from '../worker/talk'
import { del, get, put } from '@vercel/blob'

const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32)
/** How one person is named to another: different for every reader, and useless to anyone else. */
const tag = (viewer: string, other: string) => hash('friend:' + viewer + ':' + other)
/** Voice messages are kept one to a file, so reading the messages stays light. */
const clipFile = (key: string) => `social/voice/${key}.txt`
const VOICE_BYTES = 600_000
const AUDIO = /^data:audio\/(webm|mp4|ogg|mpeg|wav)(;codecs=[\w.]+)?;base64,[A-Za-z0-9+/=]+$/
/** Recordings nothing points to any more are deleted. */
const sweep = async (before: Talk, after: Talk) => { const still = clipsIn(after), gone = [...clipsIn(before)].filter(k => !still.has(k)); if (gone.length) await del(gone.map(clipFile)).catch(() => {}) }
const feeds = store('social/feed.json', EMPTY_FEED), talks = store('social/talk.json', EMPTY_TALK)

async function handle(request: Request) {
  const url = new URL(request.url), rooms = url.searchParams.get('with') === 'rooms', talking = rooms || url.searchParams.get('with') === 'friends'
  const listening = url.searchParams.get('with') === 'voice'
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
    if (request.method === 'GET' && listening) {
      const at = { room: url.searchParams.get('room') ?? '', who: url.searchParams.get('who') ?? '', id: url.searchParams.get('id') ?? '' }
      const key = clipOf(await talks.read(), /^[a-f0-9]{48}$/.test(secret) ? owner : '', at, Date.now(), tag)
      const found = key ? await get(clipFile(key), { access: 'private' }) : null
      return found?.stream ? Response.json({ data: await new Response(found.stream).text() }, { headers }) : fail(404, 'gone')
    }
    // The handles to offer under the search box.
    const q = url.searchParams.get('q')
    if (request.method === 'GET' && talking && q !== null) return Response.json({ handles: searchHandles(await talks.read(), owner, q.slice(0, 26)) }, { headers })
    if (request.method === 'GET') return Response.json(talking ? shown(await talks.read(), owner, Date.now(), tag) : await seen(), { headers })
    if (request.method !== 'POST' || request.headers.get('x-eaves') !== '1') return fail(405, 'method')
    if (!/^[a-f0-9]{48}$/.test(secret)) return fail(401, 'account')
    // Only a voice message is large. Half a minute of speech fits well inside this.
    if (!(Number(request.headers.get('content-length')) <= (talking ? VOICE_BYTES : 4000))) return fail(413, 'size')
    const action = await request.json() as Action & TalkAction
    const visitor = hash((process.env.BLOB_STORE_ID ?? '') + (request.headers.get('x-real-ip') ?? 'local'))
    if (talking) {
      const feed = await feeds.read(), handle = Object.entries(feed.names).find(([, o]) => o === owner)?.[0] ?? ''
      // Where a recording is kept is decided here, never by the sender.
      delete action.clip
      const step = (old: Talk) => applyTalk(old, action, owner, { handle, face: feed.faces?.[owner] ?? '', from: visitor, tag, find: h => (Object.hasOwn(feed.names, h) ? feed.names[h] : undefined) }, Date.now())
      const sound = action.voice && (action.type === 'say' || action.type === 'post') ? action.data ?? '' : ''
      delete action.data
      if (sound) {
        if (typeof sound !== 'string') return refuse('voice')
        if (sound.length > VOICE_BYTES) return fail(413, 'size')
        if (!AUDIO.test(sound)) return refuse('voice')
        action.clip = randomUUID()
        // Asked before anything is stored, so a refused sender cannot use up the storage allowance.
        const no = await talks.change<string>(old => { const next = step(old); return { result: typeof next === 'string' ? next : 'reason' in next ? next.reason : '' } })
        if (no) return refuse(no)
        await put(clipFile(action.clip), sound, { access: 'private', contentType: 'text/plain' })
      }
      let before: Talk = EMPTY_TALK, after: Talk = EMPTY_TALK
      const out = await talks.change<string>(old => {
        const next = step(old)
        before = old; after = typeof next === 'string' ? old : 'reason' in next ? next.talk : next
        return typeof next === 'string' ? { result: next } : 'reason' in next ? { next: next.talk, result: next.reason } : { next, result: '' }
      }).catch(async e => {
        // The message was not saved, so its recording goes too, unless the file shows that it was saved after all.
        const { clip } = action
        if (clip) await talks.read().then(now => (clipsIn(now).has(clip) ? undefined : del(clipFile(clip)))).catch(() => {})
        throw e
      })
      await sweep(before, after)
      if (action.clip && !clipsIn(after).has(action.clip)) await del(clipFile(action.clip)).catch(() => {})
      return out ? refuse(out) : Response.json(shown(await talks.read(), owner, Date.now(), tag), { headers })
    }
    // Someone who takes everything down also leaves their friends and messages.
    if (action.type === 'leave') {
      let before: Talk = EMPTY_TALK, after: Talk = EMPTY_TALK
      await talks.change(old => { const next = applyTalk(old, { type: 'leave' }, owner, { handle: '', face: '', tag, find: () => undefined }, Date.now()); before = after = old; if (typeof next === 'string' || 'reason' in next) return { result: '' }; after = next; return { next, result: '' } })
      await sweep(before, after)
    }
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
