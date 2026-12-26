import { unkind } from './kind'
/** Friends and messages between them. Pure, so it can be tested; storage is in api/talk.ts. */
export interface Line { id: string; owner: string; text: string; at: number }
export interface Person { handle: string; face: string; friends: string[]; /** Requests this person said no to, so they are not asked again for a month. */ no?: { from: string; at: number }[]; asks: { from: string; at: number }[]; blocked: string[]; /** Times a message was refused for its words. */ strikes: number[]; mutedUntil?: number; at: number }
export interface Complaint { by: string; about: string; at: number; lines: Line[] }
export interface Talk { people: Record<string, Person>; chats: Record<string, Line[]>; complaints: Complaint[]; writes: [number, string][] }
export const EMPTY_TALK: Talk = { people: {}, chats: {}, complaints: [], writes: [] }
export interface TalkAction { type: string; to?: string; text?: string; id?: string; animal?: string; adult?: boolean }

const DAY = 86_400_000, KEEP_DAYS = 30, KEEP_LINES = 100
/** Free storage has a monthly allowance that the voice and photo tools share, so all messages together stop here each day. */
export const TALK_DAY = 150
export const chatOf = (a: string, b: string) => [a, b].sort().join('.')
const drop = (list: string[], x: string) => list.filter(y => y !== x)

/** Returns the new state, or a short reason it was refused, with the state too when the refusal itself is remembered. */
export function applyTalk(old: Talk, a: TalkAction, owner: string, who: { handle: string; face: string; find: (handle: string) => string | undefined }, now: number): Talk | string | { reason: string; talk: Talk } {
  const t: Talk = { people: { ...old.people }, chats: { ...old.chats }, complaints: old.complaints.filter(x => now - x.at < KEEP_DAYS * DAY), writes: old.writes.filter(([at]) => now - at < DAY) }
  for (const [k, lines] of Object.entries(t.chats)) { const kept = lines.filter(l => now - l.at < KEEP_DAYS * DAY).slice(-KEEP_LINES); if (kept.length) t.chats[k] = kept; else delete t.chats[k] }
  const edit = (id: string, change: Partial<Person>) => { t.people[id] = { ...t.people[id]!, ...change } }
  const part = (x: string, y: string) => { for (const [p, q] of [[x, y], [y, x]] as const) if (t.people[p]) edit(p, { friends: drop(t.people[p]!.friends, q), asks: t.people[p]!.asks.filter(k => k.from !== q) }) }
  if (a.type === 'leave') {
    if (!t.people[owner]) return old
    for (const id of Object.keys(t.people)) if (id !== owner) part(id, owner)
    // Blocks against this person, reports about them and a mute all stay, so leaving and coming back clears nothing.
    const muted = t.people[owner]!.mutedUntil ?? 0
    delete t.people[owner]
    if (muted > now) t.people[owner] = { handle: '', face: '', friends: [], asks: [], blocked: [], strikes: [], mutedUntil: muted, at: 0 }
    for (const k of Object.keys(t.chats)) if (k.split('.').includes(owner)) delete t.chats[k]
    return t
  }
  // Getting away from someone always works, whatever the limits say.
  const safety = ['block', 'unfriend', 'report', 'decline', 'unsay'].includes(a.type)
  if (!safety) {
    if (t.writes.length >= TALK_DAY) return 'day'
    if (t.writes.filter(([at, o]) => o === owner && now - at < 60_000).length >= 12) return 'minute'
    if (t.writes.filter(([, o]) => o === owner).length >= 60) return 'day'
  } else if (t.writes.filter(([, o]) => o === owner).length >= 260) return 'day'
  t.writes = [...t.writes, [now, owner]]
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
  const other = who.find((a.to ?? '').normalize('NFKC').trim().replace(/^@/, '').toLowerCase())
  if (!other) return 'nobody'
  if (other === owner) return 'yourself'
  const them = t.people[other], key = chatOf(owner, other)
  if (a.type === 'unfriend') {
    // The last lines stay out of sight for a while, so either side can still report what was said.
    const lines = t.chats[key] ?? []
    part(owner, other); if (!lines.length) delete t.chats[key]
    return t
  }
  if (a.type === 'decline') { edit(owner, { asks: me.asks.filter(x => x.from !== other), no: [...(me.no ?? []).filter(x => x.from !== other && now - x.at < KEEP_DAYS * DAY), { from: other, at: now }].slice(-200) }); return t }
  if (a.type === 'block') { part(owner, other); edit(owner, { blocked: [...new Set([...me.blocked, other])].slice(-500) }); return t }
  if (a.type === 'unblock') { edit(owner, { blocked: drop(me.blocked, other) }); return t }
  if (a.type === 'unsay') { if (!(t.chats[key] ?? []).some(l => l.id === a.id && l.owner === owner)) return 'gone'; t.chats[key] = t.chats[key]!.filter(l => l.id !== a.id); return t }
  if (a.type === 'report') {
    // Only people who were connected can report each other's messages, once each, so it cannot be used to silence a stranger.
    const lines = t.chats[key] ?? []
    if (!lines.some(l => l.owner === other) && !me.asks.some(x => x.from === other)) return 'gone'
    if (!t.complaints.some(x => x.by === owner && x.about === other)) t.complaints = [...t.complaints, { by: owner, about: other, at: now, lines: lines.slice(-10) }].slice(-500)
    if (them && new Set(t.complaints.filter(x => x.about === other).map(x => x.by)).size >= 3) edit(other, { mutedUntil: now + 7 * DAY })
    part(owner, other); edit(owner, { blocked: [...new Set([...me.blocked, other])] }); delete t.chats[key]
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
    const text = typeof a.text === 'string' ? a.text.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 500) : ''
    if (!text) return 'empty'
    const bad = unkind(text)
    if (bad === 'contact') return bad
    if (bad) {
      // The words are not kept, only that it happened. Three in a day pause messages for an hour, six for a day.
      const strikes = [...me.strikes.filter(x => now - x < DAY), now]
      edit(owner, { strikes, ...(strikes.length >= 6 ? { mutedUntil: now + DAY } : strikes.length >= 3 ? { mutedUntil: now + 3_600_000 } : {}) })
      return { reason: bad, talk: t }
    }
    const lines = t.chats[key] ?? []
    t.chats[key] = [...lines, { id: now.toString(36) + owner.slice(0, 4) + lines.length, owner, text, at: now }].slice(-KEEP_LINES)
    return t
  }
  return 'type'
}

/** Only this person's own friends, requests and messages. No owner id leaves the server. */
export function viewTalk(t: Talk, owner: string, now: number) {
  const me = t.people[owner]
  if (!me?.at) return { joined: false as const, friends: [], asks: [], sent: [], blocked: [], muted: 0 }
  const card = (id: string) => ({ handle: t.people[id]?.handle ?? '', face: t.people[id]?.face ?? '' })
  return {
    joined: true as const, muted: (me.mutedUntil ?? 0) > now ? me.mutedUntil! : 0,
    friends: me.friends.filter(f => t.people[f]?.at).map(f => ({ ...card(f), lines: (t.chats[chatOf(owner, f)] ?? []).filter(l => now - l.at < KEEP_DAYS * DAY).map(l => ({ id: l.id, mine: l.owner === owner, text: l.text, at: l.at })) }))
      .sort((a, b) => (b.lines.at(-1)?.at ?? 0) - (a.lines.at(-1)?.at ?? 0)),
    asks: me.asks.filter(x => t.people[x.from]?.at).map(x => ({ ...card(x.from), at: x.at })),
    sent: Object.entries(t.people).filter(([, p]) => p.asks.some(x => x.from === owner)).map(([id]) => card(id)),
    blocked: me.blocked.map(card).filter(x => x.handle),
  }
}
export type TalkView = ReturnType<typeof viewTalk>
