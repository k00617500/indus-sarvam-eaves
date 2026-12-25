import model from '../content/signModel.json'

/** One hand as 21 points: x and y as shares of the picture, z on the scale of x. */
export type Hand = readonly { x: number; y: number; z: number }[]
export type Points = readonly (readonly number[])[]
/** Letters the camera check knows. J and Z are drawn in the air, so one still hand cannot show them. */
export const SIGN_LETTERS = model.letters
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
/** A reading counts only when the model is at least this sure. */
export const SURE = .8

/** Wrist at zero, longest reach at one. `aspect` is width over height of the picture. The same steps are in training/train_signs.py. */
export function shapeOf(hand: Hand, aspect: number): Points {
  const w = hand[0]!, p = hand.map(h => [(h.x - w.x) * aspect, h.y - w.y, (h.z - w.z) * aspect])
  const reach = Math.max(...p.map(([x, y]) => Math.hypot(x!, y!))) || 1
  return p.map(q => q.map(v => v / reach))
}

/** Letters with how likely each is, best first. Runs on this device. */
export function readSign(p: Points): { letter: string; share: number }[] {
  const x = p.flat(), layer = (input: readonly number[], w: number[][], b: number[]) => b.map((bias, j) => input.reduce((sum, v, i) => sum + v * w[i]![j]!, bias))
  const out = layer(layer(x, model.w1, model.b1).map(v => Math.max(0, v)), model.w2, model.b2)
  const top = Math.max(...out), e = out.map(v => Math.exp(v - top)), all = e.reduce((a, b) => a + b, 0)
  return e.map((v, i) => ({ letter: SIGN_LETTERS[i]!, share: v / all })).sort((a, b) => b.share - a.share)
}

const mirror = (p: Points): Points => p.map(([x, y, z]) => [-x!, y!, z!])
/** A real volunteer's hand for a letter, turned so it is always a right hand seen from the front. */
export function typicalHand(letter: string): Points | null {
  const p = (model.typical as Record<string, Points>)[letter]
  if (!p) return null
  const right = 'CGHOPQ'.includes(letter) ? p[8]![0]! > 0 : p[5]![0]! > p[17]![0]!
  return right ? p : mirror(p)
}

const FINGERS = ['thumb', 'index finger', 'middle finger', 'ring finger', 'little finger']
/** The finger that is furthest from the usual shape of a letter, or null when all are close. */
export function fingerOff(p: Points, letter: string): string | null {
  const usual = typicalHand(letter)
  if (!usual) return null
  const gaps = [usual, mirror(usual)].map(u => FINGERS.map((_, f) => [2, 3, 4].reduce((s, k) => { const i = f * 4 + k; return s + Math.hypot(p[i]![0]! - u[i]![0]!, p[i]![1]! - u[i]![1]!) / 3 }, 0)))
  const sum = (g: number[]) => g.reduce((a, b) => a + b, 0), best = sum(gaps[0]!) <= sum(gaps[1]!) ? gaps[0]! : gaps[1]!
  const worst = Math.max(...best)
  return worst > .16 ? FINGERS[best.indexOf(worst)]! : null
}

/** Letters of a word that can be spelled, without accents. */
export const spellable = (word: string) => word.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 16)
