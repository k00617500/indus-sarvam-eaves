/** The community of the demo account. It runs the server's own rules inside this browser with invented people, and nothing is sent. */
import { apply, view, type Action, type Feed, type FeedView } from '../../worker/social'
import { applyTalk, chatOf, EMPTY_TALK, viewRooms, viewTalk, type Talk, type TalkAction } from '../../worker/talk'
import { DEMO_SECRET } from '../core/demoData'
import { dayKey } from '../core/data'
import { weekOf } from '../core/daily'
import { loadItem, saveItem } from '../platform/storage'

const HOUR = 3_600_000, DAY = 24 * HOUR, ME = DEMO_SECRET
const PEOPLE = [['asha', 'Asha', 'myna'], ['ravi', 'Ravi', 'panda'], ['mei', 'Mei', 'koala'], ['diego', 'Diego', 'myna']] as const
const tag = (viewer: string, other: string) => `demo:${viewer}:${other}`
interface State { feed: Feed; talk: Talk }

function start(now: number): State {
  const everyone = [[ME, 'DemoLearner', 'panda'], ...PEOPLE] as const, week = weekOf(dayKey(now))
  const post = (id: string, owner: string, by: string, text: string, phrase: string, language: string, ago: number, likes: string[], replies: [string, string, string][] = []) =>
    ({ id, by, owner, text, language, phrase, at: now - ago, likes, reposts: [], reports: [], replies: replies.map(([o, b, t], i) => ({ id: `${id}-${i}`, owner: o, by: b, text: t, at: now - ago + (i + 1) * HOUR })) })
  const feed: Feed = {
    names: Object.fromEntries(everyone.map(([o, h]) => [h.toLowerCase(), o])), faces: Object.fromEntries(everyone.map(([o, , f]) => [o, f])), writes: [],
    posts: [
      post('d1', 'asha', 'Asha', 'Bargained for mangoes entirely in Hindi today. #market', 'कितने का है?', 'Hindi', 3 * HOUR, [ME, 'ravi', 'mei'], [['ravi', 'Ravi', 'Did the price come down?'], ['asha', 'Asha', 'By ten rupees!']]),
      post('d2', 'mei', 'Mei', 'First week of Tamil. The greeting is finally sticking. #tamil', 'வணக்கம்', 'Tamil', 20 * HOUR, ['diego']),
      post('d3', 'diego', 'Diego', 'Who wants to practise directions this evening? #practice', 'स्टेशन कहाँ है?', 'Hindi', 2 * DAY, [ME, 'asha']),
    ],
    board: ([[ME, 'DemoLearner', 186, 9, 24, 9], ['asha', 'Asha', 412, 17, 41, 21], ['ravi', 'Ravi', 265, 12, 30, 5], ['mei', 'Mei', 140, 7, 12, 3], ['diego', 'Diego', 96, 5, 9, 2]] as const).map(([owner, by, xp, level, solid, streak]) => ({ owner, by, solid, answers: solid * 7, streak, xp, level, week, points: Math.round(xp / 2), at: now - HOUR })),
    duels: [{ id: 'q1', by: 'Ravi', owner: 'ravi', to: 'DemoLearner', toOwner: ME, lang: 'hi-IN', ids: ['greet0', 'way0', 'market0', 'food0', 'help0'], score: 4, at: now - 5 * HOUR, ends: now + 5 * DAY, answers: [] }],
  }
  const line = (owner: string, text: string, ago: number, i: number) => ({ id: `l${i}-${owner.slice(0, 4)}`, owner, text, at: now - ago })
  const person = (handle: string, face: string, friends: string[], asks: { from: string; at: number }[] = []) => ({ handle, face, friends, asks, blocked: [], strikes: [], at: now - 9 * DAY })
  const talk: Talk = {
    ...EMPTY_TALK,
    people: { [ME]: person('DemoLearner', 'panda', ['asha', 'ravi'], [{ from: 'mei', at: now - 2 * HOUR }]), asha: person('Asha', 'myna', [ME]), ravi: person('Ravi', 'panda', [ME]), mei: person('Mei', 'koala', []), diego: person('Diego', 'myna', []) },
    chats: {
      [chatOf(ME, 'asha')]: [line('asha', 'नमस्ते! Ready for today’s challenge?', 5 * HOUR, 1), line(ME, 'हाँ, चलिए!', 4 * HOUR, 2), line('asha', 'Say “kitne ka hai” at the market and tell me how it goes.', 30 * 60_000, 3)],
      [chatOf(ME, 'ravi')]: [line('ravi', 'I sent you a challenge. Beat four out of five.', 5 * HOUR, 4)],
    },
    rooms: {
      lobby: ([['diego', 'Hola! Learning Hindi before my trip to Jaipur.'], ['asha', 'Welcome! Start with नमस्ते, it opens every door.'], ['mei', 'The camera check for signs is fun.']] as const).map(([o, text], i) => ({ ...line(o, text, (3 - i) * HOUR, 10 + i), handle: PEOPLE.find(p => p[0] === o)![1], face: PEOPLE.find(p => p[0] === o)![2] })),
      help: [{ ...line('mei', 'How do I ask for the bill politely in Tamil?', 6 * HOUR, 20), handle: 'Mei', face: 'koala' }, { ...line('ravi', 'Try: பில் கொடுங்க (bill kodunga).', 5 * HOUR, 21), handle: 'Ravi', face: 'panda' }],
      practice: [{ ...line('asha', 'Directions practice at seven. Who is in?', 2 * HOUR, 30), handle: 'Asha', face: 'myna' }],
      places: [{ ...line('ravi', 'The tea near Hawa Mahal is worth the walk.', 26 * HOUR, 40), handle: 'Ravi', face: 'panda' }],
    },
  }
  return { feed, talk }
}

let kept: State | undefined
async function state() {
  if (kept) return kept
  const raw = await loadItem('demo-community').catch(() => null)
  return kept = raw ? JSON.parse(raw) as State : start(Date.now())
}
const save = (next: State) => { kept = next; return saveItem('demo-community', JSON.stringify(next)).catch(() => {}) }

export async function demoFeed(action?: Action): Promise<FeedView & { reason?: string }> {
  const now = Date.now(), s = await state()
  if (!action) return view(s.feed, ME, now, s.talk.people[ME]?.blocked ?? [])
  const next = apply(s.feed, action, ME, 'demo', now)
  if (typeof next === 'string') return { ...view(s.feed, ME, now), reason: next }
  await save({ ...s, feed: { ...next, writes: [] } })
  return view(next, ME, now, s.talk.people[ME]?.blocked ?? [])
}
export async function demoTalk(of: 'friends' | 'rooms', action?: TalkAction): Promise<{ view: ReturnType<typeof viewTalk> | ReturnType<typeof viewRooms>; reason?: string }> {
  const now = Date.now(), s = await state(), shown = of === 'rooms' ? viewRooms : viewTalk
  if (!action) return { view: shown(s.talk, ME, now, tag) }
  const out = applyTalk(s.talk, action, ME, { handle: 'DemoLearner', face: 'panda', find: h => s.feed.names[h], tag }, now)
  if (typeof out === 'string') return { view: shown(s.talk, ME, now, tag), reason: out }
  const talk = { ...('reason' in out ? out.talk : out), writes: [] }
  await save({ ...s, talk })
  return { view: shown(talk, ME, now, tag), ...('reason' in out ? { reason: out.reason } : {}) }
}
