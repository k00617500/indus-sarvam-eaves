import { unkind } from './kind'
/** Friends and messages between them. Pure, so it can be tested; storage is in api/talk.ts. */
export interface Line { id: string; owner: string; text: string; at: number; /** When it was taken out of sight. The week for a report counts from here. */ gone?: number; /** A voice message: where its sound is kept, and how long it is. */ clip?: string; voice?: number; editedAt?: number; /** The words before the last edit, kept for three minutes. */ was?: string; /** One reaction per person. */ reactions?: Record<string, string>; /** People who deleted it for themselves only. */ hiddenFor?: string[] }
export interface Person { handle: string; face: string; friends: string[]; /** Requests this person said no to, so they are not asked again for a month. */ no?: { from: string; at: number }[]; asks: { from: string; at: number }[]; blocked: string[]; /** Times a message was refused for its words. */ strikes: number[]; mutedUntil?: number; at: number }
export interface Complaint { by: string; about: string; at: number; lines: Line[] ; from?: string }
/** The public rooms. Anyone may read them; writing needs a handle and the same age tick as friends. */
export const ROOMS = [['lobby', 'Everyone'], ['help', 'Ask for help'], ['practice', 'Practise together'], ['places', 'Places and food']] as const
export interface Shout extends Line { handle: string; face: string; /** Who reported it. */ flags?: string[]; /** The addresses the reports came from. From three it is hidden from all, so made-up identities on one connection count once. */ froms?: string[] }
const ROOM_DAYS = 14, ROOM_LINES = 100, HIDE_AT = 3
export interface Talk { rooms?: Record<string, Shout[]>; people: Record<string, Person>; chats: Record<string, Line[]>; complaints: Complaint[]; /** Lines taken back or left behind, kept a week so they can still be reported. Nobody sees them again. */ removed?: Record<string, Line[]>; /** When, who, from which address, and 1 for getting away from someone or 2 for a reaction or a delete for yourself. */ writes: [number, string, string?, (1 | 2)?][] }
export const REACTIONS = ['❤️', '😆', '😮', '😢', '😠', '👍']
/** A message can be changed this long after it is sent, and its earlier words are shown this long after a change. */
export const EDIT_MS = 180_000
export const VOICE_SECONDS = 30
export const EMPTY_TALK: Talk = { people: {}, chats: {}, complaints: [], writes: [] }
export interface TalkAction { /** A voice message: the seconds it lasts. The server puts the recording away and sets `clip`. */ voice?: number; data?: string; clip?: string; emoji?: string; type: string; room?: string; /** A handle, only to ask someone new. */ to?: string; /** Anyone already known, by the id in this person's own view, so a handle that changed hands can never receive their words. */ who?: string; text?: string; id?: string; animal?: string; adult?: boolean }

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
  const stale = <L extends Line>(l: L): L => { if (!l.was || now - (l.editedAt ?? 0) < EDIT_MS) return l; const { was: _, ...rest } = l; return rest as L }
  for (const k of Object.keys(t.chats)) t.chats[k] = t.chats[k]!.map(stale)
  for (const k of Object.keys(t.rooms)) t.rooms[k] = t.rooms[k]!.map(stale)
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
  // Small taps (reactions, deleting for yourself) do not use up the shared allowance for messages.
  const safety = ['block', 'unfriend', 'report', 'decline', 'unsay', 'unpost', 'flag'].includes(a.type), light = a.type === 'react' || a.type === 'hide', from = who.from ?? owner
  const kind = safety ? 1 : light ? 2 : undefined
  const same = t.writes.filter(x => x[3] === kind), own = same.filter(x => x[1] === owner), near = same.filter(x => x[2] === from)
  if (own.filter(([at]) => now - at < 60_000).length >= (kind ? 20 : 12)) return 'minute'
  // People on one network share an address, so its limit is wider than a person's.
  if (own.length >= (kind ? 100 : 60) || near.length >= (safety ? 500 : light ? 200 : 70)) return 'enough'
  if (!safety && same.length >= (light ? 200 : TALK_DAY)) return 'day'
  t.writes = [...t.writes, kind ? [now, owner, from, kind] : [now, owner, from]]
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
  /** What a new message holds: a recording, or words that passed the check. */
  const body = (): { text: string; clip?: string; voice?: number } | string | { reason: string; talk: Talk } => {
    if (!a.voice) return checked()
    if ((me.mutedUntil ?? 0) > now) return 'muted'
    const voice = Math.round(a.voice)
    return a.clip && voice >= 1 && voice <= VOICE_SECONDS ? { text: '', clip: a.clip, voice } : 'voice'
  }
  /** What can be done to a message in a room or a chat alike. Returns the changed message, or why not. */
  const touch = <L extends Line>(l: L): L | string | { reason: string; talk: Talk } => {
    if (a.type === 'react') {
      const { [owner]: was, ...others } = l.reactions ?? {}
      if (a.emoji && !REACTIONS.includes(a.emoji)) return 'type'
      return { ...l, reactions: a.emoji && a.emoji !== was ? { ...others, [owner]: a.emoji } : others }
    }
    if (a.type === 'hide') return { ...l, hiddenFor: [...new Set([...(l.hiddenFor ?? []), owner])].slice(-500) }
    if (l.owner !== owner || l.voice) return 'gone'
    if (now - l.at > EDIT_MS) return 'late'
    const words = checked()
    if (typeof words === 'string' || 'reason' in words) return words
    return words.text === l.text ? l : { ...l, was: l.text, text: words.text, editedAt: now }
  }
  if (['react', 'hide', 'edit'].includes(a.type)) {
    const room = a.room ? ROOMS.find(r => r[0] === a.room)?.[0] : undefined
    const list: Line[] = room ? t.rooms[room] ?? [] : other && me.friends.includes(other) ? t.chats[chatOf(owner, other)] ?? [] : []
    const line = list.find(x => x.id === a.id)
    if (!line) return 'gone'
    const changed = touch(line)
    if (typeof changed === 'string' || 'reason' in changed) return changed
    const next = list.map(x => (x === line ? changed : x))
    if (room) t.rooms[room] = next as Shout[]; else t.chats[chatOf(owner, other!)] = next
    return t
  }
  if (a.type === 'post' || a.type === 'unpost' || a.type === 'flag') {
    const room = ROOMS.find(r => r[0] === a.room)?.[0]
    if (!room) return 'gone'
    const posts = t.rooms[room] ?? []
    if (a.type === 'post') {
      const words = body()
      if (typeof words === 'string' || 'reason' in words) return words
      t.rooms[room] = [...posts, { id: now.toString(36) + owner.slice(0, 4) + posts.length, owner, handle: who.handle || me.handle, face: who.face || me.face, ...words, at: now }].slice(-ROOM_LINES)
      return t
    }
    const post = posts.find(x => x.id === a.id)
    if (!post || (a.type === 'unpost') !== (post.owner === owner)) return 'gone'
    if (a.type === 'unpost') { t.rooms[room] = posts.filter(x => x !== post); return t }
    if (post.flags?.includes(owner)) return old
    const flags = [...(post.flags ?? []), owner], froms = [...new Set([...(post.froms ?? post.flags ?? []), from])]
    t.rooms[room] = posts.map(x => (x === post ? { ...x, flags, froms } : x))
    t.complaints = [...t.complaints, { by: owner, from, about: post.owner, at: now, lines: [kept(post)] }].slice(-500)
    // Three different people in a week, whether about one message or several, pause the writer.
    if (t.people[post.owner] && new Set(t.complaints.filter(x => x.about === post.owner).map(x => x.from ?? x.by)).size >= HIDE_AT) edit(post.owner, { mutedUntil: Math.max(t.people[post.owner]!.mutedUntil ?? 0, now + DAY) })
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
    if (!again) t.complaints = [...t.complaints, { by: owner, from, about: other, at: now, lines: lines.filter(l => theirs.has(l) || recent.has(l)).map(kept) }].slice(-500)
    if (!again && !them) t.people[other] = { handle: '', face: '', friends: [], asks: [], blocked: [], strikes: [], at: 0 }
    if (!again && new Set(t.complaints.filter(x => x.about === other).map(x => x.from ?? x.by)).size >= 3) edit(other, { mutedUntil: now + 7 * DAY })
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
    const words = body()
    if (typeof words === 'string' || 'reason' in words) return words
    const lines = t.chats[key] ?? []
    t.chats[key] = [...lines, { id: now.toString(36) + owner.slice(0, 4) + lines.length, owner, ...words, at: now }].slice(-KEEP_LINES)
    return t
  }
  return 'type'
}

/** What a report keeps of a message. */
const kept = (l: Line): Line => ({ id: l.id, owner: l.owner, text: l.text, at: l.at, ...(l.was ? { was: l.was } : {}), ...(l.clip ? { clip: l.clip, voice: l.voice } : {}) })
/** One message as one person sees it. */
const seenBy = (l: Line, owner: string, now: number) => {
  const tally: Record<string, number> = {}
  for (const e of Object.values(l.reactions ?? {})) tally[e] = (tally[e] ?? 0) + 1
  return { id: l.id, mine: !!owner && l.owner === owner, text: l.text, at: l.at, voice: l.voice ?? 0, edited: !!l.editedAt, was: l.was && now - (l.editedAt ?? 0) < EDIT_MS ? l.was : '',
    reactions: Object.entries(tally).map(([emoji, n]) => ({ emoji, n })), reacted: l.reactions?.[owner] ?? '' }
}
export type Seen = ReturnType<typeof seenBy>
const hidden = (l: Line, owner: string) => !!owner && !!l.hiddenFor?.includes(owner)
/** Every recording a saved state still points to. */
export const clipsIn = (t: Talk) => new Set([...Object.values(t.rooms ?? {}), ...Object.values(t.chats), ...Object.values(t.removed ?? {}), ...t.complaints.map(c => c.lines)].flat().flatMap(l => (l.clip ? [l.clip] : [])))
/** Where the recording of a message is kept, only for someone who can see that message. */
export function clipOf(t: Talk, owner: string, at: { room?: string; who?: string; id?: string }, now: number, tag: Tag) {
  if (at.room) return viewRooms(t, owner, now, tag).rooms.find(r => r.id === at.room)?.lines.some(l => l.id === at.id && l.voice) ? t.rooms?.[at.room]?.find(l => l.id === at.id)?.clip ?? '' : ''
  const me = t.people[owner], other = me?.friends.find(f => tag(owner, f) === at.who)
  return other ? t.chats[chatOf(owner, other)]?.find(l => l.id === at.id && !hidden(l, owner))?.clip ?? '' : ''
}

/** Only this person's own friends, requests and messages. No owner id leaves the server. */
export function viewTalk(t: Talk, owner: string, now: number, tag: Tag) {
  const me = t.people[owner]
  if (!me?.at) return { joined: false as const, friends: [], asks: [], sent: [], past: [], blocked: [], muted: 0 }
  const card = (id: string) => ({ id: tag(owner, id), handle: t.people[id]?.handle ?? '', face: t.people[id]?.face ?? '' })
  return {
    joined: true as const, muted: (me.mutedUntil ?? 0) > now ? me.mutedUntil! : 0,
    friends: me.friends.filter(f => t.people[f]?.at).map(f => ({ ...card(f), lines: (t.chats[chatOf(owner, f)] ?? []).filter(l => now - l.at < KEEP_DAYS * DAY && !hidden(l, owner)).map(l => seenBy(l, owner, now)) }))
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
    rooms: ROOMS.map(([id, name]) => ({ id, name, lines: (t.rooms?.[id] ?? []).filter(l => now - l.at < ROOM_DAYS * DAY && (l.froms ?? l.flags ?? []).length < HIDE_AT && !l.flags?.includes(owner) && !me?.blocked.includes(l.owner) && !hidden(l, owner))
      .map(l => ({ ...seenBy(l, owner, now), by: tag(owner, l.owner), handle: l.handle, face: l.face })) })),
  }
}
export type RoomsView = ReturnType<typeof viewRooms>
/** How far apart two handles are, letter by letter. */
const distance = (a: string, b: string) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) row = row.reduce<number[]>((next, _, j) => (j ? [...next, Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + +(a[i - 1] !== b[j - 1]))] : [i]), [])
  return row[b.length]!
}
/** Handles to offer under the search box. Nothing typed: the people met most recently. Otherwise the closest first. Only members can look. */
export function searchHandles(t: Talk, owner: string, q: string, limit = 6): { handle: string; face: string }[] {
  const me = t.people[owner]
  if (!me?.at) return []
  const open = Object.entries(t.people).filter(([id, p]) => id !== owner && p.at && p.handle && !me.blocked.includes(id) && !p.blocked.includes(owner))
  const last = (id: string) => Math.max(t.chats[chatOf(owner, id)]?.at(-1)?.at ?? 0, me.asks.find(x => x.from === id)?.at ?? 0, t.people[id]?.asks.find(x => x.from === owner)?.at ?? 0,
    ...Object.values(t.rooms ?? {}).flatMap(l => l.filter(x => x.owner === id).map(x => x.at)))
  const want = q.normalize('NFKC').trim().replace(/^@/, '').toLowerCase()
  // Lower is closer: the same name, then one that starts so, then one that holds it, then a near spelling.
  const score = (h: string) => (h === want ? 0 : h.startsWith(want) ? 1 + h.length / 100 : h.includes(want) ? 2 + h.indexOf(want) / 100 : 3 + distance(want, h.slice(0, want.length + 2)))
  const rows = open.map(([id, p]) => ({ handle: p.handle, face: p.face, last: last(id), score: want ? score(p.handle.toLowerCase()) : 0 }))
    .filter(r => !want || r.score < 3 + Math.max(1, Math.floor(want.length / 3)) + .5)
  return rows.sort((a, b) => a.score - b.score || b.last - a.last || a.handle.localeCompare(b.handle)).slice(0, limit).map(({ handle, face }) => ({ handle, face }))
}
/** A new handle is shown to friends at once, so they always see who they are writing to. */
export const renameTalk = (t: Talk, owner: string, handle: string, face: string): Talk => {
  const p = t.people[owner]
  if (!p?.at || (p.handle === handle && p.face === (face || p.face))) return t
  const rooms = Object.fromEntries(Object.entries(t.rooms ?? {}).map(([k, l]) => [k, l.map(x => (x.owner === owner ? { ...x, handle, face: face || x.face } : x))]))
  return { ...t, rooms, people: { ...t.people, [owner]: { ...p, handle, face: face || p.face } } }
}
export type TalkView = ReturnType<typeof viewTalk>
