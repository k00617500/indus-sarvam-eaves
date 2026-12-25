import { expect, test } from 'vitest'
import { fingerOff, readSign, shapeOf, SIGN_LETTERS, spellable, typicalHand } from '../src/core/signs'

test('reads the typical hand of every letter, from either hand', () => {
  for (const l of SIGN_LETTERS) {
    const hand = typicalHand(l)!
    for (const side of [1, -1]) expect(readSign(hand.map(([x, y, z]) => [x! * side, y!, z!]))[0]!.letter).toBe(l)
    expect(fingerOff(hand, l)).toBeNull()
  }
  expect(typicalHand('J')).toBeNull()
})
test('size and place in the picture do not matter', () => {
  const hand = typicalHand('L')!.map(([x, y, z]) => ({ x: .6 + x! * .2 / 1.5, y: .7 + y! * .2, z: z! * .2 / 1.5 }))
  shapeOf(hand, 1.5).forEach((p, i) => p.forEach((v, k) => expect(v).toBeCloseTo(typicalHand('L')![i]![k]!, 2)))
})
test('names the finger that is wrong', () => { expect(fingerOff(typicalHand('L')!, 'I')).toMatch(/finger|thumb/) })
test('spells names without accents or spaces', () => { expect(spellable('José Ñ. 2')).toBe('JOSEN') })
