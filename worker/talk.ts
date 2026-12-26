import { unkind } from './kind'
/** Friends and messages between them. Pure, so it can be tested; storage is in api/talk.ts. */
export interface Line { id: string; owner: string; text: string; at: number; /** When it was taken out of sight. The week for a report counts from here. */ gone?: number }
export interface Person { handle: string; face: string; friends: string[]; /** Requests this person said no to, so they are not asked again for a month. */ no?: { from: string; at: number }[]; asks: { from: string; at: number }[]; blocked: string[]; /** Times a message was refused for its words. */ strikes: number[]; mutedUntil?: number; at: number }
export interface Complaint { by: string; about: string; at: number; lines: Line[] ; from?: string }
/** The public rooms. Anyone may read them; writing needs a handle and the same age tick as friends. */
export const ROOMS = [['lobby', 'Everyone'], ['help', 'Ask for help'], ['practice', 'Practise together'], ['places', 'Places and food']] as const
export interface Shout extends Line { handle: string; face: string; /** Who reported it. */ flags?: string[]; /** The addresses the reports came from. From three it is hidden from all, so made-up identities on one connection count once. */ froms?: string[] }
const ROOM_DAYS = 14, ROOM_LINES = 100, HIDE_AT = 3
export interface Talk { rooms?: Record<string, Shout[]>; people: Record<string, Person>; chats: Record<string, Line[]>; complaints: Complaint[]; /** Lines taken back or left behind, kept a week so they can still be reported. Nobody sees them again. */ removed?: Record<string, Line[]>; /** When, who, from which address, and 1 for getting away from someone. */ writes: [number, string, string?, 1?][] }
export const EMPTY_TALK: Talk = { people: {}, chats: {}, complaints: [], writes: [] }
export interface TalkAction { type: string; room?: string; /** A handle, only to ask someone new. */ to?: string; /** Anyone already known, by the id in this person's own view, so a handle that changed hands can never receive their words. */ who?: string; text?: string; id?: string; animal?: string; adult?: boolean }

const DAY = 86_400_000, KEEP_DAYS = 30, KEEP_LINES = 100, REPORT_DAYS = 7
/** Free storage has a monthly allowance that the voice and photo tools share, so all messages together stop here each day. */
export const TALK_DAY = 150
export const chatOf = (a: string, b: string) => [a, b].sort().join('.')
const drop = (list: string[], x: string) => list.filter(y => y !== x)

/** Who is asking: their public handle, where they ask from, how a handle is looked up, and how one person is named to another. */
export interface Asker { handle: string; face: string; from?: string; find: (handle: string) => string | undefined; tag: Tag }
export type Tag = (viewer: string, other: string) => string
/** Returns the new state, or a short reason it was refused, with the state too when the refusal itself is remembered. */
export function applyTalk(old: Talk, a: TalkAction, owner: string, who: Asker, now: number): Talk | string | { reason: string; talk: Talk } {
  const t: Talk = { people: { ...old.people }, chats: { ...old.chats }, complaints: old.complaints.filter(x => now - x.at < KEEP_DAYS * DAY), writes: old.writes.filter(([at]) => now - at < DAY), removed: Object.fromEntries(Object.entries(old.removed ?? {}).map(([k, l]) => [k, l.filter(x => now - (x.gone ?? x.at) < REPORT_DAYS * DAY)] as const).filter(([, l]) => l.length)) }
  t.rooms = Object.fromEntries(Object.entries(old.rooms ?? {}).map(([k, l]) => [k, l.filter(x => now - x.at < ROOM_DAYS * DAY).slice(-ROOM_LINES)] as const).filter(([, l]) => l.length))
  for (const [k, lines] of Object.entries(t.chats)) { const kept = lines.filter(l => now - l.at < KEEP_DAYS * DAY).slice(-KEEP_LINES); if (kept.length) t.chats[k] = kept; else delete t.chats[k] }
  /** Keeps the last lines of each side, so nobody can push a bad line out with harmless ones. */
  const hide = (k: string, lines: Line[]) => {
    const all = [...(t.removed![k] ?? []), ...lines.map(l => ({ ...l, gone: now }))], last = new Set(k.split('.').flatMap(p => all.filter(l => l.owner === p).slice(-30)))
    if (all.length) t.removed![k] = all.filter(l => last.has(l))
  }
  const edit = (id: string, change: Partial<Person>) => { t.people[id] = { ...t.people[id]!, ...change } }
  const part = (x: string, y: string) => { for (const [p, q] of [[x, y], [y, x]] as const) if (t.people[p]) edit(p, { friends: drop(t.people[p]!.friends, q), asks: t.people[p]!.asks.filter(k => k.from !== q) }) }
  if (a.type === 'leave') {
    if (!t.people[owner]) return old
    for (const id of Object.keys(t.people)) if (id !== owner) part(id, owner)
    // Blocks against this person, reports about them and a mute all stay, so leaving and coming back clears nothing.
    const muted = t.people[owner]!.mutedUntil ?? 0
    delete t.people[owner]
    for (const [k, l] of Object.entries(t.rooms)) t.rooms[k] = l.filter(x => x.owner !== owner)
    if (muted > now) t.people[owner] = { handle: '', face: '', friends: [], asks: [], blocked: [], strikes: [], mutedUntil: muted, at: 0 }
    // What was written stays reportable for its week, so leaving first is no way out.
    for (const k of Object.keys(t.chats)) if (k.split('.').includes(owner)) { hide(k, t.chats[k]!); delete t.chats[k] }
    return t
  }
  const partner = (k: string) => { const [x, y] = k.split('.'); return x === owner ? y! : y === owner ? x! : '' }
  const mine = t.people[owner], known = mine ? [...mine.friends, ...mine.asks.map(x => x.from), ...mine.blocked, ...[...Object.keys(t.chats), ...Object.keys(t.removed!)].map(partner), ...Object.values(t.rooms).flat().map(x => x.owner).filter(x => x !== owner)].filter(Boolean) : []
  const other = a.type === 'ask' ? who.find((a.to ?? '').normalize('NFKC').trim().replace(/^@/, '').toLowerCase()) : known.find(x => who.tag(owner, x) === a.who)
  // Saying the same thing twice changes nothing, so it is not counted.
  if (mine && other && (a.type === 'block' && mine.blocked.includes(other) && !mine.friends.includes(other) || a.type === 'decline' && !mine.asks.some(x => x.from === other) || a.type === 'unfriend' && !mine.friends.includes(other)
    || a.type === 'report' && mine.blocked.includes(other) && old.complaints.some(x => x.by === owner && x.about === other && now - x.at < KEEP_DAYS * DAY))) return old
  // Getting away from someone works whatever the limits say, and never uses up what the others have. Each person and each address has its own limit.
  const safety = ['block', 'unfriend', 'report', 'decline', 'unsay', 'unpost', 'flag'].includes(a.type), from = who.from ?? owner
  const same = t.writes.filter(x => !!x[3] === safety), own = same.filter(x => x[1] === owner), near = same.filter(x => x[2] === from)
  if (own.filter(([at]) => now - at < 60_000).length >= (safety ? 20 : 12)) return 'minute'
  // People on one network share an address, so its limit is wider than a person's.
  if (own.length >= (safety ? 100 : 60) || near.length >= (safety ? 500 : 70)) return 'enough'
  if (!safety && same.length >= TALK_DAY) return 'day'
  t.writes = [...t.writes, safety ? [now, owner, from, 1] : [now, owner, from]]
  if (a.type === 'join') {
    if (!a.adult) return 'age'
    if (!who.handle) return 'handle'
    if (Object.keys(t.people).length >= 5000) return 'full'
    const was = t.people[owner]
    t.people[owner] = { ...(was ?? { friends: [], asks: [], blocked: [], strikes: [] }), handle: who.handle, face: who.face, at: now }
    return t
  }
  const me = t.people[owner]
  if (!me?.at) return 'join'
  edit(owner, { handle: who.handle || me.handle, face: who.face || me.face })
  /** The words as they may be sent, or why not. Refused words are never kept, only that it happened. */
  const checked = (): { text: string } | string | { reason: string; talk: Talk } => {
    if ((me.mutedUntil ?? 0) > now) return 'muted'
    const text = typeof a.text === 'string' ? a.text.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 500) : ''
    if (!text) return 'empty'
    const bad = unkind(text)
    if (bad === 'contact') return bad
    if (!bad) return { text }
    // Three in a day pause messages for an hour, six for a day.
    const strikes = [...me.strikes.filter(x => now - x < DAY), now]
    edit(owner, { strikes, ...(strikes.length >= 6 ? { mutedUntil: now + DAY } : strikes.length >= 3 ? { mutedUntil: now + 3_600_000 } : {}) })
    return { reason: bad, talk: t }
  }
  if (a.type === 'post' || a.type === 'unpost' || a.type === 'flag') {
    const room = ROOMS.find(r => r[0] === a.room)?.[0]
    if (!room) return 'gone'
    const posts = t.rooms[room] ?? []
    if (a.type === 'post') {
      const words = checked()
      if (typeof words === 'string' || 'reason' in words) return words
      t.rooms[room] = [...posts, { id: now.toString(36) + owner.slice(0, 4) + posts.length, owner, handle: who.handle || me.handle, face: who.face || me.face, text: words.text, at: now }].slice(-ROOM_LINES)
      return t
    }
    const post = posts.find(x => x.id === a.id)
    if (!post || (a.type === 'unpost') !== (post.owner === owner)) return 'gone'
    if (a.type === 'unpost') { t.rooms[room] = posts.filter(x => x !== post); return t }
    if (post.flags?.includes(owner)) return old
    const flags = [...(post.flags ?? []), owner], froms = [...new Set([...(post.froms ?? []), from])]
    t.rooms[room] = posts.map(x => (x === post ? { ...x, flags, froms } : x))
    t.complaints = [...t.complaints, { by: owner, from, about: post.owner, at: now, lines: [{ id: post.id, owner: post.owner, text: post.text, at: post.at }] }].slice(-500)
    // Three different people in a week, whether about one message or several, pause the writer.
    if (t.people[post.owner] && new Set(t.complaints.filter(x => x.about === post.owner).map(x => x.from ?? x.by)).size >= HIDE_AT) edit(post.owner, { mutedUntil: now + DAY })
    return t
  }
  if (!other) return a.type === 'ask' ? 'nobody' : a.type === 'say' ? 'not-friends' : 'gone'
  if (other === owner) return 'yourself'
  const them = t.people[other], key = chatOf(owner, other)
  /** Takes lines out of sight for both, and keeps them a week for a report. */
  const stash = (lines: Line[]) => hide(key, lines)
  if (a.type === 'unfriend') {
    stash(t.chats[key] ?? []); part(owner, other); delete t.chats[key]
    return t
  }
  if (a.type === 'decline') { edit(owner, { asks: me.asks.filter(x => x.from !== other), no: [...(me.no ?? []).filter(x => x.from !== other && now - x.at < KEEP_DAYS * DAY), { from: other, at: now }].slice(-200) }); return t }
  if (a.type === 'block') { stash(t.chats[key] ?? []); delete t.chats[key]; part(owner, other); edit(owner, { blocked: [...new Set([...me.blocked, other])].slice(-500) }); return t }
  if (a.type === 'unblock') { edit(owner, { blocked: drop(me.blocked, other) }); return t }
  if (a.type === 'unsay') { if (!(t.chats[key] ?? []).some(l => l.id === a.id && l.owner === owner)) return 'gone'; stash(t.chats[key]!.filter(l => l.id === a.id)); t.chats[key] = t.chats[key]!.filter(l => l.id !== a.id); return t }
  if (a.type === 'report') {
    // Only people who were connected can report each other's messages, once each, so it cannot be used to silence a stranger.
    const lines = [...(t.removed![key] ?? []), ...(t.chats[key] ?? [])].sort((x, y) => x.at - y.at)
    if (!lines.some(l => l.owner === other) && !me.asks.some(x => x.from === other)) return 'gone'
    const again = t.complaints.some(x => x.by === owner && x.about === other), theirs = new Set(lines.filter(l => l.owner === other).slice(-10)), recent = new Set(lines.slice(-10))
    if (!again) t.complaints = [...t.complaints, { by: owner, about: other, at: now, lines: lines.filter(l => theirs.has(l) || recent.has(l)) }].slice(-500)
    if (!again && !them) t.people[other] = { handle: '', face: '', friends: [], asks: [], blocked: [], strikes: [], at: 0 }
    if (!again && new Set(t.complaints.filter(x => x.about === other).map(x => x.by)).size >= 3) edit(other, { mutedUntil: now + 7 * DAY })
    part(owner, other); edit(owner, { blocked: [...new Set([...me.blocked, other])] }); stash(t.chats[key] ?? []); delete t.chats[key]
    return t
  }
  if ((me.mutedUntil ?? 0) > now) return 'muted'
  // A person who blocked you, and one who has not joined, look the same, so nobody learns that they were blocked.
  const closed = !them?.at || them.blocked.includes(owner)
  if (a.type === 'ask') {
    if (me.blocked.includes(other)) return 'blocked'
    if (me.friends.includes(other)) return 'already'
    if (closed) return 'away'
    if (me.asks.some(x => x.from === other)) { edit(owner, { asks: me.asks.filter(x => x.from !== other), friends: [...me.friends, other] }); edit(other, { friends: [...them.friends, owner] }); return t }
    if (them.asks.some(x => x.from === owner) || them.no?.some(x => x.from === owner && now - x.at < KEEP_DAYS * DAY)) return 'asked'
    if (Object.values(t.people).filter(p => p.asks.some(x => x.from === owner && now - x.at < DAY)).length >= 10) return 'ask-limit'
    if (me.friends.length >= 200 || them.asks.length >= 100) return 'full'
    edit(other, { asks: [...them.asks.filter(x => now - x.at < KEEP_DAYS * DAY), { from: owner, at: now }] })
    return t
  }
  if (a.type === 'accept') {
    if (!me.asks.some(x => x.from === other)) return 'gone'
    edit(owner, { asks: me.asks.filter(x => x.from !== other), friends: [...new Set([...me.friends, other])] })
    if (them) edit(other, { friends: [...new Set([...them.friends, owner])] })
    return t
  }
  if (a.type === 'say') {
    if (!me.friends.includes(other) || closed) return 'not-friends'
    const words = checked()
    if (typeof words === 'string' || 'reason' in words) return words
    const lines = t.chats[key] ?? []
    t.chats[key] = [...lines, { id: now.toString(36) + owner.slice(0, 4) + lines.length, owner, text: words.text, at: now }].slice(-KEEP_LINES)
    return t
  }
  return 'type'
}

/** Only this person's own friends, requests and messages. No owner id leaves the server. */
export function viewTalk(t: Talk, owner: string, now: number, tag: Tag) {
  const me = t.people[owner]
  if (!me?.at) return { joined: false as const, friends: [], asks: [], sent: [], past: [], blocked: [], muted: 0 }
  const card = (id: string) => ({ id: tag(owner, id), handle: t.people[id]?.handle ?? '', face: t.people[id]?.face ?? '' })
  return {
    joined: true as const, muted: (me.mutedUntil ?? 0) > now ? me.mutedUntil! : 0,
    friends: me.friends.filter(f => t.people[f]?.at).map(f => ({ ...card(f), lines: (t.chats[chatOf(owner, f)] ?? []).filter(l => now - l.at < KEEP_DAYS * DAY).map(l => ({ id: l.id, mine: l.owner === owner, text: l.text, at: l.at })) }))
      .sort((a, b) => (b.lines.at(-1)?.at ?? 0) - (a.lines.at(-1)?.at ?? 0)),
    asks: me.asks.filter(x => t.people[x.from]?.at).map(x => ({ ...card(x.from), at: x.at })),
    sent: Object.entries(t.people).filter(([, p]) => p.asks.some(x => x.from === owner)).map(([id]) => card(id)),
    /** People whose chat ended this week and who wrote something, so they can still be reported. */
    past: Object.entries(t.removed ?? {}).flatMap(([k, lines]) => {
      const [x, y] = k.split('.'), other = x === owner ? y! : y === owner ? x! : ''
      return other && !me.friends.includes(other) && lines.some(l => l.owner === other && now - (l.gone ?? l.at) < REPORT_DAYS * DAY) && !t.complaints.some(c => c.by === owner && c.about === other) ? [card(other)] : []
    }),
    blocked: me.blocked.map(card).filter(x => x.handle),
  }
}
/** What is public: no owner id leaves the server, only a name for each writer that differs for every reader. */
export function viewRooms(t: Talk, owner: string, now: number, tag: Tag) {
  const me = t.people[owner]
  return {
    joined: !!me?.at, muted: (me?.mutedUntil ?? 0) > now ? me!.mutedUntil! : 0,
    rooms: ROOMS.map(([id, name]) => ({ id, name, lines: (t.rooms?.[id] ?? []).filter(l => now - l.at < ROOM_DAYS * DAY && (l.froms?.length ?? 0) < HIDE_AT && !l.flags?.includes(owner) && !me?.blocked.includes(l.owner))
      .map(l => ({ id: l.id, by: tag(owner, l.owner), handle: l.handle, face: l.face, mine: !!owner && l.owner === owner, text: l.text, at: l.at })) })),
  }
}
export type RoomsView = ReturnType<typeof viewRooms>
/** A new handle is shown to friends at once, so they always see who they are writing to. */
export const renameTalk = (t: Talk, owner: string, handle: string, face: string): Talk => {
  const p = t.people[owner]
  if (!p?.at || (p.handle === handle && p.face === (face || p.face))) return t
  const rooms = Object.fromEntries(Object.entries(t.rooms ?? {}).map(([k, l]) => [k, l.map(x => (x.owner === owner ? { ...x, handle, face: face || x.face } : x))]))
  return { ...t, rooms, people: { ...t.people, [owner]: { ...p, handle, face: face || p.face } } }
}
export type TalkView = ReturnType<typeof viewTalk>
