import { isAnimal } from '../src/core/animals'
import { unkind } from './kind'
/** Rules for the public feed and leaderboard. Pure, so they can be tested; storage is in api/social.ts. */
export interface Reply { id: string; by: string; owner: string; text: string; at: number; reports?: string[] }
export interface PublicPost { id: string; by: string; owner: string; text: string; language: string; phrase: string; at: number; likes: string[]; reposts: string[]; replies: Reply[]; reports: string[]; from?: string }
export interface Score { owner: string; by: string; solid: number; answers: number; streak: number; /** Points from challenge levels, all languages together. */ xp?: number; level?: number; /** The Monday of the week those points belong to. */ week?: string; points?: number; at: number }
/** Five phrases one person answered and dares another to beat. `to` is empty when anyone may play. */
export interface Duel { id: string; by: string; owner: string; to: string; toOwner: string; lang: string; ids: string[]; score: number; at: number; /** When it closes. Older ones have none and stay open a week. */ ends?: number; answers: { by: string; owner: string; score: number; at: number }[] }
export interface Feed { /** The animal each person chose, by owner. */ faces?: Record<string, string>; duels?: Duel[]; names: Record<string, string>; /** Handles given up in the last month. Only the person who had one may take it back. */ held?: Record<string, { owner: string; at: number }>; posts: PublicPost[]; board: Score[]; writes: [number, string][] }
export const EMPTY_FEED: Feed = { names: {}, posts: [], board: [], writes: [] }

export interface Action { type: string; week?: string; points?: number; animal?: string; xp?: number; level?: number; handle?: string; text?: string; language?: string; phrase?: string; id?: string; /** One reply under that post. */ reply?: string; to?: string; lang?: string; ids?: string[]; days?: number; score?: number; solid?: number; answers?: number; streak?: number }

const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e]/g, '').trim().slice(0, max) : '')
const count = (n: unknown, max: number) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max ? n : null)
const toggle = (list: string[], who: string) => (list.includes(who) ? list.filter(x => x !== who) : [...list, who].slice(-500))

const DAY = 86_400_000
const endOf = (d: Duel) => d.ends ?? d.at + 7 * DAY

/** How long a handle rests before someone else may take it, so nobody can step into another person's friendships. */
const HOLD = 30 * DAY
/** Returns the new feed, or a short reason it was refused. `owner` is derived from the device secret, `visitor` from the address. `shut` says whether the first person blocked the second. */
export function apply(feed: Feed, a: Action, owner: string, visitor: string, now: number, shut: (by: string, who: string) => boolean = () => false): Feed | string {
  const writes = feed.writes.filter(([t]) => now - t < 86_400_000)
  // Taking your own things down is never refused for being over a limit.
  const removing = a.type === 'delete' || a.type === 'leave' || a.type === 'unreply'
  const held = Object.fromEntries(Object.entries(feed.held ?? {}).filter(([, h]) => now - h.at < HOLD))
  const giveUp = (keep = '') => Object.fromEntries(Object.entries(feed.names).filter(([k, o]) => o === owner && k !== keep).map(([k]) => [k, { owner, at: now }]))
  if (!removing) {
    if (writes.filter(([t, v]) => v === visitor && now - t < 60_000).length >= 20) return 'minute'
    if (writes.filter(([, v]) => v === visitor).length >= 60 || writes.length >= 150) return 'day'
  }
  // Nothing of theirs is stored, so nothing is written.
  if (a.type === 'leave' && !Object.values(feed.names).includes(owner) && !feed.posts.some(p => p.owner === owner) && !(feed.duels ?? []).some(d => d.owner === owner || d.answers.some(x => x.owner === owner))) return feed
  if (a.type === 'leave') return {
    writes, held: { ...held, ...giveUp() },
    posts: feed.posts.filter(p => p.owner !== owner).map(p => ({ ...p, replies: p.replies.filter(r => r.owner !== owner), likes: p.likes.filter(x => x !== owner), reposts: p.reposts.filter(x => x !== owner) })),
    board: feed.board.filter(s => s.owner !== owner),
    duels: (feed.duels ?? []).filter(d => d.owner !== owner && d.toOwner !== owner).map(d => ({ ...d, answers: d.answers.filter(x => x.owner !== owner) })),
    names: Object.fromEntries(Object.entries(feed.names).filter(([, o]) => o !== owner)),
    faces: Object.fromEntries(Object.entries(feed.faces ?? {}).filter(([o]) => o !== owner)),
  }
  if (a.type === 'delete') {
    if (feed.posts.find(p => p.id === a.id)?.owner !== owner) return 'not-yours'
    return { ...feed, writes, posts: feed.posts.filter(p => p.id !== a.id) }
  }
  // A reply can be taken down by the person who wrote it and by the person whose post it is under.
  if (a.type === 'unreply') {
    const post = feed.posts.find(p => p.id === a.id), reply = post?.replies.find(r => r.id === a.reply)
    if (!post || !reply || (reply.owner !== owner && post.owner !== owner)) return 'not-yours'
    return { ...feed, writes, posts: feed.posts.map(p => (p === post ? { ...p, replies: p.replies.filter(r => r !== reply) } : p)) }
  }
  // NFKC folds look-alike forms such as full-width letters onto the plain ones.
  const handle = clean(a.handle, 24).normalize('NFKC').replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/^@/, '')
  if (!/^[\p{L}\p{M}\p{N}_]{2,24}$/u.test(handle)) return 'handle'
  const key = handle.toLowerCase()
  // Latin mixed with Cyrillic or Greek is how look-alike names are made.
  if (/\p{Script=Latin}/u.test(key) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(key)) return 'handle'
  if ((feed.names[key] && feed.names[key] !== owner) || (held[key] && held[key].owner !== owner)) return 'taken'
  if (feed.names[key] !== owner && unkind(key.replace(/_/g, ' '), true)) return 'unkind'
  // Compared without accents, digits or underscores. Ordinary words that contain "eaves" stay allowed.
  const plain = key.normalize('NFKD').replace(/[\p{M}\p{N}_]/gu, '')
  if (/admin|moderator|official|sarvam|(?<![lhr])eaves/.test(plain) || key.split('_').some(w => /^(admin|administrator|moderator|official|support|eaves|sarvam|sarvamai)\p{N}*$/u.test(w))) return 'taken'
  // One handle each, so nobody can sit on many names.
  const names = Object.fromEntries(Object.entries(feed.names).filter(([, o]) => o !== owner))
  // A new name carries over to what was already shared, so the old one cannot be used to pose as its author.
  const renamed = <T extends { owner: string; by: string }>(x: T): T => (x.owner === owner && x.by !== handle ? { ...x, by: handle } : x)
  const next: Feed = { names: { ...names, [key]: owner }, held: Object.fromEntries(Object.entries({ ...held, ...giveUp(key) }).filter(([k]) => k !== key).slice(-5000)), posts: feed.posts.map(p => renamed({ ...p, replies: p.replies.map(renamed) })), board: feed.board.map(renamed),
    duels: (feed.duels ?? []).map(d => renamed({ ...d, to: d.toOwner === owner ? handle : d.to, answers: d.answers.map(renamed) })), writes: [...writes, [now, visitor]] }
  const face = typeof a.animal === 'string' && isAnimal(a.animal) ? a.animal : ''
  next.faces = Object.fromEntries([...Object.entries(feed.faces ?? {}).filter(([o]) => o !== owner), ...(face ? [[owner, face]] : [])])
  if (Object.keys(next.names).length > 5000) return 'full'
  const change = (fn: (p: PublicPost) => PublicPost | null) => {
    const post = next.posts.find(p => p.id === a.id)
    // Someone who was blocked can still report, but cannot reach the other person.
    if (!post || (a.type !== 'report' && shut(post.owner, owner))) return 'gone'
    next.posts = next.posts.flatMap(p => (p.id === a.id ? [fn(p)].filter((x): x is PublicPost => !!x) : [p]))
    return next
  }
  const id = now.toString(36) + owner.slice(0, 6)
  if (a.type === 'post') {
    const text = clean(a.text, 500), phrase = clean(a.phrase, 300), language = clean(a.language, 60)
    if (!text && !phrase) return 'empty'
    const bad = unkind(text, true) || unkind(phrase, true) || unkind(language)
    if (bad) return bad
    if (feed.posts.filter(p => (p.owner === owner || p.from === visitor) && now - p.at < 86_400_000).length >= 10) return 'post-limit'
    next.posts = [{ id, by: handle, owner, from: visitor, text, phrase, language, at: now, likes: [], reposts: [], replies: [], reports: [] }, ...next.posts].slice(0, 300)
    return next
  }
  /** Only claims the handle, before finding friends. */
  if (a.type === 'hello') return next
  if (a.type === 'like') return change(p => ({ ...p, likes: toggle(p.likes, owner) }))
  if (a.type === 'repost') return change(p => ({ ...p, reposts: toggle(p.reposts, owner) }))
  if (a.type === 'reply') {
    const text = clean(a.text, 300)
    const bad = unkind(text, true)
    if (bad) return bad
    return text ? change(p => ({ ...p, replies: [...p.replies, { id, by: handle, owner, text, at: now }].slice(-50) })) : 'empty'
  }
  if (a.type === 'report' && a.reply) return change(p => ({ ...p, replies: p.replies.map(r => (r.id === a.reply && !r.reports?.includes(visitor) ? { ...r, reports: [...(r.reports ?? []), visitor] } : r)) }))
  if (a.type === 'report') return change(p => ({ ...p, reports: p.reports.includes(visitor) ? p.reports : [...p.reports, visitor] }))
  if (a.type === 'score') {
    const solid = count(a.solid, 5000), answers = count(a.answers, 100_000), streak = count(a.streak, 3660), xp = count(a.xp ?? 0, 1_000_000), level = count(a.level ?? 0, 5000)
    if (xp === null || level === null || solid === null || answers === null || streak === null) return 'score'
    const points = count(a.points ?? 0, 20_000), week = typeof a.week === 'string' && /^\d{4}-\d\d-\d\d$/.test(a.week) && Math.abs(Date.parse(a.week) - now) < 9 * DAY ? a.week : ''
    if (points === null) return 'score'
    next.board = [...next.board.filter(s => s.owner !== owner), { owner, by: handle, solid, answers, streak, xp, level, ...(week ? { week, points } : {}), at: now }]
      .sort((x, y) => (y.xp ?? 0) - (x.xp ?? 0) || y.solid - x.solid || y.streak - x.streak || x.at - y.at).slice(0, 200)
    return next
  }
  if (a.type === 'challenge') {
    const rival = clean(a.to, 25).normalize('NFKC').replace(/^@/, '').toLowerCase(), toOwner = rival ? next.names[rival] : ''
    if (toOwner === undefined || (toOwner && shut(toOwner, owner))) return 'nobody'
    if (toOwner === owner) return 'yourself'
    const score = count(a.score, 5), ids = a.ids
    if (score === null || typeof a.lang !== 'string' || !/^[a-z]{2,3}(-[A-Z]{2})?$/.test(a.lang) || !Array.isArray(ids) || new Set(ids).size !== 5 || ids.length !== 5 || !ids.every(x => typeof x === 'string' && /^[a-z]{2,10}\d{1,2}$/.test(x))) return 'score'
    if (next.duels!.filter(d => d.owner === owner && now - d.at < 86_400_000).length >= 10) return 'duel-limit'
    next.duels = [{ id, by: handle, owner, to: rival && clean(a.to, 25).normalize('NFKC').replace(/^@/, ''), toOwner, lang: a.lang, ids, score, at: now, ends: now + (count(a.days, 7) || 3) * DAY, answers: [] }, ...next.duels!].slice(0, 300)
    return next
  }
  if (a.type === 'answer') {
    const duel = next.duels!.find(d => d.id === a.id), score = count(a.score, 5)
    if (!duel || shut(duel.owner, owner)) return 'gone'
    if (score === null) return 'score'
    if (now > endOf(duel)) return 'ended'
    if (duel.owner === owner || (duel.toOwner && duel.toOwner !== owner)) return 'not-yours'
    if (duel.answers.some(x => x.owner === owner)) return 'played'
    if (duel.answers.length >= 50) return 'full'
    next.duels = next.duels!.map(d => (d === duel ? { ...d, answers: [...d.answers, { by: handle, owner, score, at: now }] } : d))
    return next
  }
  return 'type'
}

/** What anyone may see. Owner ids and reports stay on the server; three reports hide a post. */
export function view(feed: Feed, owner: string, now = Date.now(), blocked: readonly string[] = []) {
  const face = (o: string) => feed.faces?.[o] ?? ''
  return {
    posts: feed.posts.filter(p => p.reports.length < 3 && !blocked.includes(p.owner)).slice(0, 100).map(p => ({
      id: p.id, by: p.by, face: face(p.owner), text: p.text, phrase: p.phrase, language: p.language, at: p.at, mine: p.owner === owner,
      likes: p.likes.length, liked: p.likes.includes(owner), reposts: p.reposts.length, reposted: p.reposts.includes(owner),
      replies: p.replies.filter(r => (r.reports?.length ?? 0) < 3 && !blocked.includes(r.owner)).map(r => ({ id: r.id, mine: r.owner === owner, by: r.by, face: face(r.owner), text: r.text, at: r.at })),
    })),
    // The score to beat stays hidden until this person has played.
    duels: (feed.duels ?? []).filter(d => !blocked.includes(d.owner) && (!d.toOwner || d.owner === owner || d.toOwner === owner)).slice(0, 50).map(d => {
      const mine = d.owner === owner, played = d.answers.some(x => x.owner === owner)
      return { id: d.id, by: d.by, face: face(d.owner), to: d.to, lang: d.lang, ids: d.ids, at: d.at, ends: endOf(d), over: now > endOf(d), mine, forMe: d.toOwner === owner, played, score: mine || played || now > endOf(d) ? d.score : null,
        answers: mine || played || now > endOf(d) ? d.answers.map(x => ({ by: x.by, score: x.score, mine: x.owner === owner })) : [], count: d.answers.length }
    }),
    /** The tournament, by points earned since Monday. Monday starts earlier in the east, so each line names its week and the app shows the reader's own. */
    week: feed.board.filter(s => s.points && s.week && now - Date.parse(s.week) < 7.6 * DAY).sort((x, y) => y.week!.localeCompare(x.week!) || y.points! - x.points! || x.at - y.at).filter((s, i, all) => i - all.findIndex(q => q.week === s.week) < 50).map(s => ({ week: s.week!, by: s.by, face: face(s.owner), points: s.points!, streak: s.streak, mine: s.owner === owner })),
    board: feed.board.slice(0, 50).map(s => ({ by: s.by, face: face(s.owner), xp: s.xp ?? 0, level: s.level ?? 0, solid: s.solid, answers: s.answers, streak: s.streak, mine: s.owner === owner })),
  }
}
export type FeedView = ReturnType<typeof view>
