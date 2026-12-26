/**
 * Reinforcement learning on the device. Q-learning finds which kind of practice teaches this person most,
 * separately for new, half-known and well-known phrases and for bad, fair and good runs.
 */
export const DRILLS = ['cards', 'recall', 'choose', 'match'] as const
export type Drill = (typeof DRILLS)[number]
export const DRILL_NAMES: Record<Drill, string> = { cards: 'Flashcards', recall: 'Say it', choose: 'Understand', match: 'Match' }
/** What each drill was worth in each situation, and how many answers that is based on. */
export type Coach = Record<string, { q: number; n: number }>

export const RL = { rate: 0.2, future: 0.6, explore: 0.12 }
const KNOW = ['new', 'learning', 'solid'] as const, RUN = ['missing', 'mixed', 'flying'] as const
export type State = `${(typeof KNOW)[number]}-${(typeof RUN)[number]}`
export const stateName = (s: State) => {
  const [know, run] = s.split('-') as [(typeof KNOW)[number], (typeof RUN)[number]]
  return `${{ new: 'New phrases', learning: 'Half-known phrases', solid: 'Well-known phrases' }[know]}, ${{ missing: 'after some misses', mixed: 'with mixed answers', flying: 'on a good run' }[run]}`
}
/** `known` is the average estimate for the phrases in play, `recent` the last few answers, newest last. */
export function stateOf(known: number, recent: boolean[]): State {
  const last = recent.slice(-5), right = last.length ? last.filter(Boolean).length / last.length : .5
  return `${known < .4 ? 'new' : known < .8 ? 'learning' : 'solid'}-${right < .4 ? 'missing' : right < .8 ? 'mixed' : 'flying'}`
}
/** Starting guesses, used until real answers replace them: see it first, then recognise it, then say it. */
const START: Record<(typeof KNOW)[number], Record<Drill, number>> = {
  new: { cards: .5, choose: .4, match: .35, recall: .2 }, learning: { cards: .25, choose: .4, match: .35, recall: .45 }, solid: { cards: .1, choose: .25, match: .2, recall: .5 },
}
export const worth = (coach: Coach, s: State, d: Drill) => coach[`${s}|${d}`]?.q ?? START[s.split('-')[0] as (typeof KNOW)[number]][d]
export const tried = (coach: Coach, s: State, d: Drill) => coach[`${s}|${d}`]?.n ?? 0

/**
 * The reward: a right answer from memory pays more the less it was expected, and more again a day or later,
 * because that is remembering. Marking your own flashcard pays half. A miss costs a little.
 */
export function reward(a: { correct: boolean; assisted: boolean; was: number; drill: Drill; gapHours: number }): number {
  if (!a.correct) return -.1
  if (a.assisted) return 0
  return ((1 - a.was) + (a.gapHours >= 20 ? .5 : 0)) * (a.drill === 'cards' ? .5 : 1)
}
/** One step of Q-learning. */
export function learnStep(coach: Coach, from: State, drill: Drill, r: number, to: State): Coach {
  const old = worth(coach, from, drill), best = Math.max(...DRILLS.map(d => worth(coach, to, d))), n = tried(coach, from, drill)
  return { ...coach, [`${from}|${drill}`]: { q: Math.min(4, Math.max(-1, old + RL.rate * (r + RL.future * best - old))), n: n + 1 } }
}
export const ranked = (coach: Coach, s: State) => DRILLS.map(d => ({ drill: d, q: worth(coach, s, d), n: tried(coach, s, d) })).sort((a, b) => b.q - a.q)
/** Usually the best drill known so far, and now and then another one, so a better one can still be found. */
export function chooseDrill(coach: Coach, s: State, random = Math.random): { drill: Drill; exploring: boolean } {
  const list = ranked(coach, s)
  if (random() >= RL.explore) return { drill: list[0]!.drill, exploring: false }
  const others = list.slice(1).sort((a, b) => a.n - b.n)
  return { drill: others[0]!.drill, exploring: true }
}
export const steps = (coach: Coach) => Object.values(coach).reduce((n, v) => n + v.n, 0)
export const validCoach = (raw: unknown): Coach => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([k, v]) =>
  /^(new|learning|solid)-(missing|mixed|flying)\|(cards|recall|choose|match)$/.test(k) && v && Number.isFinite(v.q) && v.q >= -1 && v.q <= 4 && Number.isInteger(v.n) && v.n >= 0))
