import { expect, test } from 'vitest'
import { chooseDrill, learnStep, ranked, reward, stateOf, validCoach, type Coach, type Drill } from '../src/core/coach'
import { applyFixes, addFix } from '../src/core/fixes'
import { seeded } from '../src/core/learn'

test('a right answer that was not expected pays more, and one remembered a day later pays most', () => {
  const base = { correct: true, assisted: false, drill: 'recall' as Drill, gapHours: 0 }
  expect(reward({ ...base, was: .2 })).toBeGreaterThan(reward({ ...base, was: .9 }))
  expect(reward({ ...base, was: .2, gapHours: 30 })).toBeGreaterThan(reward({ ...base, was: .2 }))
  expect(reward({ ...base, was: .2, drill: 'cards' })).toBeLessThan(reward({ ...base, was: .2 }))
  expect(reward({ ...base, was: .2, assisted: true })).toBe(0)
  expect(reward({ ...base, was: .2, correct: false })).toBeLessThan(0)
})
test('it finds the drill that teaches this person most, whichever one that is', () => {
  for (const good of ['match', 'recall', 'choose'] as Drill[]) {
    const random = seeded(7), s = stateOf(.5, [true, false, true])
    let coach: Coach = {}
    for (let i = 0; i < 400; i++) {
      const { drill } = chooseDrill(coach, s, random), correct = random() < (drill === good ? .9 : .25)
      coach = learnStep(coach, s, drill, reward({ correct, assisted: false, was: .5, drill, gapHours: 0 }), s)
    }
    expect(ranked(coach, s)[0]!.drill).toBe(good)
  }
})
test('it still tries the others now and then', () => {
  const random = seeded(3), s = stateOf(.1, [])
  const picks = Array.from({ length: 300 }, () => chooseDrill({}, s, random))
  expect(picks.filter(p => p.exploring).length).toBeGreaterThan(15)
  expect(picks.filter(p => p.exploring).length).toBeLessThan(65)
})
test('a damaged save is ignored', () => {
  expect(validCoach({ 'new-mixed|cards': { q: 1, n: 3 }, 'x|y': { q: 1, n: 1 }, 'new-mixed|match': { q: 99, n: 1 }, 'new-mixed|recall': null })).toEqual({ 'new-mixed|cards': { q: 1, n: 3 } })
  expect(validCoach('nope')).toEqual({})
})
test('corrections move the detection, and confirmations hold it', () => {
  const said = [{ code: 'mni-IN', share: .75 }, { code: 'bn-IN', share: .25 }]
  let fixes = addFix({}, 'mni-IN', 'hi-IN')
  expect(applyFixes(said, fixes)[0]!.code).toBe('mni-IN')
  fixes = addFix(addFix(fixes, 'mni-IN', 'hi-IN'), 'mni-IN', 'hi-IN')
  expect(applyFixes(said, fixes)[0]!.code).toBe('hi-IN')
  for (let i = 0; i < 4; i++) fixes = addFix(fixes, 'mni-IN', 'mni-IN')
  expect(applyFixes(said, fixes)[0]!.code).toBe('mni-IN')
  expect(applyFixes(said, fixes).reduce((n, g) => n + g.share, 0)).toBeCloseTo(1)
})
test('Hindi that every check hears as Hindi stays Hindi', () => {
  let fixes = {}
  for (let i = 0; i < 30; i++) fixes = addFix(fixes, 'hi-IN', 'tl')
  for (const share of [1, .9, .8]) expect(applyFixes([{ code: 'hi-IN', share }, { code: 'mr-IN', share: 1 - share }], fixes)[0]).toEqual({ code: 'hi-IN', share })
})
test('a correction can be taken back', () => {
  const close = [{ code: 'hi-IN', share: .75 }, { code: 'mr-IN', share: .25 }]
  let fixes = {}
  for (let i = 0; i < 6; i++) fixes = addFix(fixes, 'hi-IN', 'tl')
  expect(applyFixes(close, fixes)[0]!.code).toBe('tl')
  for (let i = 0; i < 6; i++) fixes = addFix(fixes, 'hi-IN', 'hi-IN')
  expect(applyFixes(close, fixes)[0]!.code).toBe('hi-IN')
})
