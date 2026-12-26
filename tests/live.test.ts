import { expect, it } from 'vitest'
import { AWAY, here } from '../worker/live'

it('counts the tabs seen lately and forgets the rest', () => {
  expect(here('aaaaaaaaaaaa', 0)).toBe(1)
  expect(here('bbbbbbbbbbbb', 1000)).toBe(2)
  expect(here('bbbbbbbbbbbb', 2000)).toBe(2)
  expect(here('not an id!', 3000)).toBe(2)
  expect(here('cccccccccccc', AWAY + 2500)).toBe(1)
})
