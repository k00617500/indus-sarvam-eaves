import { expect, it } from 'vitest'
import type { Attempt } from '../src/core/data'
import { calendar, calibration, curve, evaluate, forecast, forgetting, hardest, lastDays, mixups } from '../src/core/insights'

const a = (over: Partial<Attempt>): Attempt => ({ id: 'x', lang: 'hi-IN', mode: 'recognise', correct: true, assisted: false, scene: null, at: 1_000_000_000, ...over })
it('builds the confusion matrix and skips assisted answers', () => {
  const m = evaluate([a({ was: 0.9 }), a({ was: 0.9, correct: false }), a({ was: 0.2 }), a({ was: 0.2, correct: false }), a({ was: 0.9, assisted: true }), a({})])
  expect([m.n, m.tp, m.fp, m.fn, m.tn, m.accuracy, m.f1]).toEqual([4, 1, 1, 1, 1, 0.5, 0.5])
})
it('keeps empty days and counts mix-ups', () => {
  expect(lastDays([a({})], 1_000_000_000, 3).map(d => d.total)).toEqual([0, 0, 1])
  expect(mixups([a({ picked: 'y' }), a({ picked: 'y' }), a({})])[0]).toMatchObject({ asked: 'x', picked: 'y', times: 2 })
})
it('measures forgetting, calibration and the way to solid from real answers', () => {
  const H = 3_600_000, at = 1_700_000_000_000
  const list = [a({ at, was: .1, correct: false }), a({ at: at + H / 2, was: .3 }), a({ at: at + 48 * H, was: .3, correct: false }), a({ at: at + 48 * H + 1, id: 'y', was: .9 })]
  expect(forgetting(list).map(g => [g.n, g.right])).toEqual([[1, 1], [0, 0], [1, 0], [0, 0], [0, 0]])
  expect(calibration(list).map(b => b.n)).toEqual([1, 2, 0, 0, 1])
  expect(hardest(list)).toMatchObject([{ id: 'x', n: 3, right: 1 }])
  expect(curve(list, 2)).toEqual([.5, .5, .5])
  expect(calendar(list, at + 48 * H, 2).flat().reduce((n, d) => n + (d?.total ?? 0), 0)).toBe(4)
  expect(forecast([.5, .95], .9, p => p + .25, list, at + 48 * H)).toMatchObject({ answers: 2, days: 14 })
  expect(forecast([.5], .9, p => p + .2, [], at)).toMatchObject({ days: null })
})
