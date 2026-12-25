import { expect, it } from 'vitest'
import type { Attempt } from '../src/core/data'
import { evaluate, lastDays, mixups } from '../src/core/insights'

const a = (over: Partial<Attempt>): Attempt => ({ id: 'x', lang: 'hi-IN', mode: 'recognise', correct: true, assisted: false, scene: null, at: 1_000_000_000, ...over })
it('builds the confusion matrix and skips assisted answers', () => {
  const m = evaluate([a({ was: 0.9 }), a({ was: 0.9, correct: false }), a({ was: 0.2 }), a({ was: 0.2, correct: false }), a({ was: 0.9, assisted: true }), a({})])
  expect([m.n, m.tp, m.fp, m.fn, m.tn, m.accuracy, m.f1]).toEqual([4, 1, 1, 1, 1, 0.5, 0.5])
})
it('keeps empty days and counts mix-ups', () => {
  expect(lastDays([a({})], 1_000_000_000, 3).map(d => d.total)).toEqual([0, 0, 1])
  expect(mixups([a({ picked: 'y' }), a({ picked: 'y' }), a({})])[0]).toMatchObject({ asked: 'x', picked: 'y', times: 2 })
})
