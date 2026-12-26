/** The community of the demo accounts. It runs the server's own rules inside this browser with the five invented people, and nothing is sent. */
import { apply, view, type Action, type Feed, type FeedView } from '../../worker/social'
import { applyTalk, chatOf, clipOf, clipsIn, EMPTY_TALK, searchHandles, viewRooms, viewTalk, type Talk, type TalkAction } from '../../worker/talk'
import { PACKS } from '../content/phrases'
import { demoSecret, personaOf, PERSONAS, type Persona } from '../core/demoData'
import { dayKey } from '../core/data'
import { weekOf } from '../core/daily'
import { demoAccount } from '../platform/account'
import { isDemo } from '../platform/demo'
import { loadItem, saveItem } from '../platform/storage'

const HOUR = 3_600_000, DAY = 24 * HOUR
/** The landing page preview always shows the first of them. */
const current = () => personaOf(isDemo ? '' : demoAccount() || '') ?? PERSONAS[0]!
const tag = (viewer: string, other: string) => `demo:${viewer}:${other}`
interface State { feed: Feed; talk: Talk; /** Recordings made in this demo, kept in this browser. */ voices?: Record<string, string> }

/** The same town square seen by all five: posts, replies, rooms, chats, requests, challenges and scores. */
function start(now: number, me: Persona): State {
  const id = (p: Persona) => (p.pin === me.pin ? demoSecret(me) : p.handle.toLowerCase())
  const [aarav, bea, oliver, camille, lucas] = PERSONAS as [Persona, Persona, Persona, Persona, Persona]
  const NAMES: Record<string, string> = { en: 'English', es: 'Spanish', 'hi-IN': 'Hindi', ja: 'Japanese' }
  const REPLIES = ['Nicely done!', 'How long did that take you?', 'I am trying this today.', 'Say it slowly first, it helps.', 'Proud of you!', 'Can we practise it together?']
  let n = 0
  const posts = PERSONAS.flatMap((p, i) => p.posts.map(([text, phrase, ago], j) => {
    const at = now - ago * DAY - (i + 1) * HOUR, post = `d-${p.pin}-${j}`, others = PERSONAS.filter(x => x !== p)
    return {
      id: post, owner: id(p), by: p.handle, text, language: NAMES[p.target] ?? p.target, phrase: PACKS[p.target]![phrase]!.native, at,
      likes: others.slice(0, 1 + (i + j) % 4).map(id), reposts: (i + j) % 3 === 0 ? [id(others[1]!)] : [], reports: [],
      replies: Array.from({ length: j === 2 ? 1 : 2 }, (_, k) => { const by = others[(i + j + k) % others.length]!; return { id: `${post}-${k}`, owner: id(by), by: by.handle, text: REPLIES[n++ % REPLIES.length]!, at: at + (k + 1) * HOUR / 2 } }),
    }
  })).sort((a, b) => b.at - a.at)
  const week = weekOf(dayKey(now))
  const duel = (from: Persona, to: Persona, score: number, ago: number, answers: [Persona, number][] = []) => ({ id: `q-${from.pin}-${to.pin}`, by: from.handle, owner: id(from), to: to.handle, toOwner: id(to), lang: from.target, ids: ['greet0', 'way0', 'market0', 'food0', 'help0'], score, at: now - ago * HOUR, ends: now + 5 * DAY, answers: answers.map(([p, s]) => ({ by: p.handle, owner: id(p), score: s, at: now - HOUR })) })
  const feed: Feed = {
    names: Object.fromEntries(PERSONAS.map(p => [p.handle.toLowerCase(), id(p)])), faces: Object.fromEntries(PERSONAS.map(p => [id(p), p.animal])), writes: [], posts,
    board: PERSONAS.map(p => ({ owner: id(p), by: p.handle, solid: Math.round(p.xp / 8), answers: p.days * 7, streak: p.streak, xp: p.xp, level: p.climb, week, points: p.week, at: now - HOUR })).sort((a, b) => b.xp - a.xp),
    // Everyone has one challenge waiting, one they sent, and results.
    duels: PERSONAS.flatMap((p, i) => [duel(p, PERSONAS[(i + 1) % 5]!, 4, 5 + i), duel(p, PERSONAS[(i + 2) % 5]!, 3, 30 + i, [[PERSONAS[(i + 2) % 5]!, 2 + i % 3]])]),
  }
  const line = (from: Persona, text: string, ago: number) => ({ id: `l${n++}`, owner: id(from), text, at: now - ago })
  const chat = (a: Persona, b: Persona, lines: [Persona, string, number][]) => [chatOf(id(a), id(b)), lines.map(([p, t, h]) => line(p, t, h * HOUR))] as const
  const friends: [Persona, Persona][] = [[aarav, bea], [aarav, oliver], [aarav, camille], [bea, camille], [bea, lucas], [oliver, camille], [oliver, lucas], [camille, lucas]]
  const asks: [Persona, Persona][] = [[lucas, aarav], [oliver, bea], [aarav, lucas], [bea, oliver]]
  const talk: Talk = {
    ...EMPTY_TALK,
    people: Object.fromEntries(PERSONAS.map(p => [id(p), {
      handle: p.handle, face: p.animal, blocked: [], strikes: [], at: now - 9 * DAY,
      friends: friends.flatMap(([a, b]) => (a === p ? [id(b)] : b === p ? [id(a)] : [])),
      asks: asks.filter(([, to]) => to === p).map(([from]) => ({ from: id(from), at: now - 2 * HOUR })),
    }])),
    chats: Object.fromEntries([
      chat(aarav, bea, [[bea, 'Hi Aarav! Ready for some English practice?', 6], [aarav, 'Yes! Ask me for directions.', 5], [bea, 'Excuse me, where is the bus stop?', 4], [aarav, 'Go straight, then turn left.', 1]]),
      chat(aarav, oliver, [[oliver, 'Your English post was great.', 26], [aarav, 'Thank you! How is Spanish going?', 25], [oliver, 'Slowly, but the food words stick.', 24]]),
      chat(aarav, camille, [[camille, 'Can you check my Hindi: नमस्ते, आप कैसे हैं?', 9], [aarav, 'Perfect. And you can check my English.', 8]]),
      chat(bea, camille, [[camille, 'Namaste Bea!', 30], [bea, 'Hello! Your streak is amazing.', 29]]),
      chat(bea, lucas, [[lucas, 'How do you keep practising every day?', 12], [bea, 'Ten minutes after lunch. Same time daily.', 11]]),
      chat(oliver, camille, [[oliver, 'Which topic are you on?', 50], [camille, 'Market. Bargaining is fun.', 49]]),
      chat(oliver, lucas, [[lucas, 'I sent you a challenge!', 7], [oliver, 'Accepted. Prepare to lose.', 6]]),
      chat(camille, lucas, [[camille, 'ありがとう, did I get that right?', 20], [lucas, 'You did! धन्यवाद to you too.', 19]]),
    ]),
    rooms: Object.fromEntries((['lobby', 'help', 'practice', 'places'] as const).map((room, r) => [room, PERSONAS.map((p, i) => ({ ...line(p, p[room], (r * 7 + (5 - i) * 2) * HOUR), handle: p.handle, face: p.animal }))])),
  }
  return { feed, talk }
}

let kept: State | undefined, keptFor = ''
async function state() {
  const who = current()
  if (kept && keptFor === who.pin) return kept
  const raw = await loadItem('demo-community').catch(() => null)
  keptFor = who.pin
  return kept = raw ? JSON.parse(raw) as State : start(Date.now(), who)
}
const save = (next: State) => { kept = next; return saveItem('demo-community', JSON.stringify(next)).catch(() => {}) }

export async function demoFeed(action?: Action): Promise<FeedView & { reason?: string }> {
  const now = Date.now(), s = await state(), ME = demoSecret(current())
  if (!action) return view(s.feed, ME, now, s.talk.people[ME]?.blocked ?? [])
  const next = apply(s.feed, action, ME, 'demo', now)
  if (typeof next === 'string') return { ...view(s.feed, ME, now), reason: next }
  await save({ ...s, feed: { ...next, writes: [] } })
  return view(next, ME, now, s.talk.people[ME]?.blocked ?? [])
}
export async function demoTalk(of: 'friends' | 'rooms', action?: TalkAction): Promise<{ view: ReturnType<typeof viewTalk> | ReturnType<typeof viewRooms>; reason?: string }> {
  const now = Date.now(), s = await state(), shown = of === 'rooms' ? viewRooms : viewTalk, who = current(), ME = demoSecret(who)
  if (!action) return { view: shown(s.talk, ME, now, tag) }
  const sound = action.voice ? action.data : undefined, clip = sound ? `demo-${now.toString(36)}` : undefined
  const out = applyTalk(s.talk, { ...action, data: undefined, clip }, ME, { handle: who.handle, face: who.animal, find: h => s.feed.names[h], tag }, now)
  if (typeof out === 'string') return { view: shown(s.talk, ME, now, tag), reason: out }
  const talk = { ...('reason' in out ? out.talk : out), writes: [] }
  const still = clipsIn(talk), voices = Object.fromEntries(Object.entries({ ...s.voices, ...(clip ? { [clip]: sound! } : {}) }).filter(([k]) => still.has(k)))
  await save({ ...s, talk, voices })
  return { view: shown(talk, ME, now, tag), ...('reason' in out ? { reason: out.reason } : {}) }
}
export async function demoSearch(q: string) { return searchHandles((await state()).talk, demoSecret(current()), q) }
export async function demoVoice(at: { room?: string; who?: string; id: string }) {
  const s = await state(), data = s.voices?.[clipOf(s.talk, demoSecret(current()), at, Date.now(), tag)]
  if (!data) throw new Error('That voice message is no longer there.')
  return data
}
