import type { Data } from './data'
import { dice, makeLevel, type Question } from './ladder'
import type { Lang } from './places'

/** The daily challenge, three small goals and the points of the week. Everything is counted from what the person really did. */
export const GOALS = [
  { id: 'daily', label: 'Play the daily challenge', icon: 'zap', to: '/app/challenges' },
  { id: 'world', label: 'Catch something real: listen, scan or translate', icon: 'mic', to: '/app/listen' },
  { id: 'practice', label: 'Answer 5 practice questions', icon: 'book-open', to: '/app/learn' },
] as const
export type Goal = (typeof GOALS)[number]['id']
/** Points for each finished goal, and for finishing all three. */
export const GOAL_XP = 20, ALL_XP = 40

const DAY = 86_400_000
const dayNumber = (day: string) => Math.round(Date.parse(day + 'T00:00:00Z') / DAY)
/** Monday of that week, so everyone's week starts together. */
export const weekOf = (day: string) => { const n = dayNumber(day), monday = n - ((n + 3) % 7); return new Date(monday * DAY).toISOString().slice(0, 10) }
export const daysLeft = (day: string) => dayNumber(weekOf(day)) + 7 - dayNumber(day)
export const weekPoints = (days: Data['days'], day: string) => Object.entries(days).reduce((n, [d, v]) => (weekOf(d) === weekOf(day) ? n + v.xp : n), 0)

/** Everyone learning a language gets the same questions on the same day. They get harder from Monday to Sunday. */
export function dailyQuiz(lang: Lang, day: string, book?: Data['book']): Question[] {
  let seed = 7
  for (const ch of day + lang) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  return makeLevel(lang, [2, 6, 11, 15, 21, 25, 31][(dayNumber(day) + 3) % 7]!, dice(seed), book).slice(0, 8)
}
export const goalProgress = (d: Data, day: string, on: (at: number) => string): Record<Goal, number> => ({
  daily: d.days[day]?.best === undefined ? 0 : 1,
  world: d.history.some(h => on(h.at) === day) || d.days[day]?.caught ? 1 : 0,
  practice: Math.min(1, d.attempts.filter(a => on(a.at) === day).length / 5),
})
/** Adds points to today. A goal pays once. */
export function earn(days: Data['days'], day: string, xp: number, goal?: Goal): Data['days'] {
  const was = days[day] ?? { xp: 0, done: [] }
  if (goal && was.done.includes(goal)) return days
  const done = goal ? [...was.done, goal] : was.done, all = goal && GOALS.every(g => done.includes(g.id))
  return { ...days, [day]: { ...was, xp: was.xp + xp + (all ? ALL_XP : 0), done } }
}
export const caught = (days: Data['days'], day: string): Data['days'] => (days[day]?.caught ? days : { ...days, [day]: { ...(days[day] ?? { xp: 0, done: [] }), caught: true } })
/** Days in a row. One missed day in any seven is a rest day and does not end it. */
export function restingStreak(days: string[], today: string): { days: number; rested: boolean } {
  const done = new Set(days.map(dayNumber))
  let at = dayNumber(today), n = 0, since = 7, rested = false
  if (!done.has(at)) at--
  for (;;) {
    if (done.has(at)) { n++; since++; at-- } else if (n && since >= 7 && done.has(at - 1)) { rested ||= n < 7; since = 0; at-- } else return { days: n, rested }
  }
}
