import { expect, it } from 'vitest'
import { fromBackup, toCsv } from '../src/core/csv'
import { EMPTY, parseData } from '../src/core/data'
import { dailyQuiz, daysLeft, earn, GOALS, restingStreak, weekOf, weekPoints } from '../src/core/daily'
import { apply, EMPTY_FEED, view, type Feed } from '../worker/social'

it('gives everyone the same questions on one day, and new ones the next', () => {
  const ask = (d: string) => JSON.stringify(dailyQuiz('hi-IN', d))
  expect(dailyQuiz('hi-IN', '2026-12-26')).toHaveLength(8)
  expect(ask('2026-12-26')).toBe(ask('2026-12-26'))
  expect(ask('2026-12-26')).not.toBe(ask('2026-12-27'))
})
it('starts the week on Monday', () => {
  expect([weekOf('2026-12-26'), weekOf('2026-12-28'), daysLeft('2026-12-26'), daysLeft('2026-12-27'), daysLeft('2026-12-28')]).toEqual(['2026-12-21', '2026-12-28', 2, 1, 7])
})
it('pays each goal once and adds a bonus for all three', () => {
  let d = {}
  for (const g of GOALS) d = earn(earn(d, '2026-12-26', 20, g.id), '2026-12-26', 20, g.id)
  expect(weekPoints(d, '2026-12-27')).toBe(100)
  expect(weekPoints(d, '2026-12-28')).toBe(0)
})
it('forgives one missed day a week, not two', () => {
  expect(restingStreak(['2026-12-22', '2026-12-23', '2026-12-25', '2026-12-26'], '2026-12-26').days).toBe(4)
  expect(restingStreak(['2026-12-22', '2026-12-25', '2026-12-26'], '2026-12-26').days).toBe(2)
  expect(restingStreak(['2026-12-21', '2026-12-23', '2026-12-25', '2026-12-26'], '2026-12-26').days).toBe(3)
  expect(restingStreak([], '2026-12-26').days).toBe(0)
  // Yesterday was the rest day, and today is not over yet.
  expect(restingStreak(['2026-12-23', '2026-12-24'], '2026-12-26').days).toBe(2)
  expect(restingStreak(['2026-12-23'], '2026-12-26').days).toBe(0)
  // The same day off every week.
  expect(restingStreak(Array.from({ length: 28 }, (_, i) => i).filter(i => i % 7 !== 6).map(i => new Date(Date.parse('2026-12-01') + i * 86_400_000).toISOString().slice(0, 10)), '2026-12-27').days).toBe(24)
})
it('ranks the tournament by this week only', () => {
  const now = Date.parse('2026-12-26T10:00:00Z')
  const score = (f: Feed, handle: string, points: number, week: string, at = now) => apply(f, { type: 'score', handle, solid: 1, answers: 1, streak: 1, xp: 1, level: 1, points, week }, handle.padEnd(8, 'x'), handle, at) as Feed
  let f = score(score(EMPTY_FEED, 'ana', 50, '2026-12-21'), 'ben', 90, '2026-12-21')
  expect(view(f, '', now).week.map(s => s.by)).toEqual(['ben', 'ana'])
  f = score(f, 'cat', 10, '2026-12-28', Date.parse('2026-12-28T10:00:00Z'))
  expect(view(f, '', Date.parse('2026-12-28T11:00:00Z')).week.filter(s => s.week === '2026-12-28').map(s => s.by)).toEqual(['cat'])
  // Someone further west, where it is still Sunday, keeps their own week.
  expect(view(f, '', Date.parse('2026-12-28T11:00:00Z')).week.filter(s => s.week === '2026-12-21').map(s => s.by)).toEqual(['ben', 'ana'])
})
it('a day with a daily challenge survives a reload and a backup', () => {
  const days = { '2026-12-26': { xp: 96, done: ['world'], best: 96, caught: true } }, data = { ...EMPTY, days } as typeof EMPTY
  expect(parseData(JSON.stringify(data))?.days).toEqual(days)
  expect(fromBackup(toCsv(data))?.days).toEqual(days)
})
