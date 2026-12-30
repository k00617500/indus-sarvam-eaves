import { fits, type Glimpse } from './signPhrases'
import { fingerOff, readSign, SURE, type Points } from './signs'
import { posed, shapeOfHand, type Item, type Pose, type Shape } from './signLands'

/**
 * Checks one still hand against a drawn hand shape: which fingers are straight, where the thumb is, how far the fingers are apart and which way they point.
 * It works for any shape, so every country can use it. The letter model is used where fingers alone cannot tell shapes apart.
 */
const FINGERS = ['index finger', 'middle finger', 'ring finger', 'little finger'] as const
const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!)

interface Traits { reach: number[]; thumbIn: number; thumbOut: number; pinch: number; gaps: number[]; cross: number; way: readonly [number, number]; front: number }
export function traits(p: Points): Traits {
  const palm = far(p[0]!, p[9]!) || 1, reach = [0, 1, 2, 3].map(f => far(p[0]!, p[8 + f * 4]!) / (far(p[0]!, p[5 + f * 4]!) || 1))
  const long = [0, 1, 2, 3].filter(f => reach[f]! > 1.42), use = long.length ? long : [0, 1, 2, 3]
  // Folded fingers say little about the direction, so then the back of the hand is followed.
  const [x, y] = [0, 1].map(k => use.reduce((s, f) => s + (long.length ? p[8 + f * 4]![k]! - p[5 + f * 4]![k]! : p[5 + f * 4]![k]! - p[0]![k]!), 0)) as [number, number], size = Math.hypot(x, y) || 1
  const [a, b] = [5, 17].map(i => [p[i]![0]! - p[0]![0]!, p[i]![1]! - p[0]![1]!] as const) as [readonly [number, number], readonly [number, number]]
  return {
    reach, thumbIn: far(p[4]!, p[17]!) / palm, thumbOut: far(p[4]!, p[5]!) / palm, pinch: far(p[4]!, p[8]!) / palm,
    gaps: [0, 1, 2].map(f => far(p[8 + f * 4]!, p[12 + f * 4]!) / palm), way: [x / size, y / size],
    // Below zero when the index and middle finger cross.
    cross: Math.max(-.3, Math.min(.3, (p[12]![0]! - p[8]![0]!) * Math.sign(p[9]![0]! - p[5]![0]!) / palm)),
    front: a[0] * b[1] - a[1] * b[0],
  }
}
const WAYS = { up: 'up', down: 'down', side: 'sideways' } as const
const wayOf = ([x, y]: readonly [number, number]): keyof typeof WAYS => Math.abs(x) > Math.abs(y) ? 'side' : y < 0 ? 'up' : 'down'

/** What to change first, or an empty text when the hand is right. `facing` also checks which side of the hand is shown. */
export function fault(p: Points, goal: Points, facing = false): string {
  const is = traits(p), want = traits(goal)
  for (const [f, name] of FINGERS.entries()) {
    const gap = is.reach[f]! - want.reach[f]!
    if (want.reach[f]! > 1.55 ? is.reach[f]! < 1.5 : want.reach[f]! < 1.2 ? is.reach[f]! > 1.42 : Math.abs(gap) > .33) return want.reach[f]! > 1.2 && want.reach[f]! <= 1.55 ? `Curve your ${name} a little.` : gap < 0 ? `Straighten your ${name}.` : `Fold your ${name}.`
  }
  // Sideways hands may point to either side, because the picture is a mirror.
  const angle = Math.acos(Math.max(-1, Math.min(1, Math.abs(is.way[0] * want.way[0]) + is.way[1] * want.way[1]))) * 180 / Math.PI
  if (angle > 42) return `Point your hand ${WAYS[wayOf(want.way)]}.`
  if (want.pinch < .45 && is.pinch > .7) return 'Bring your thumb and index finger together.'
  if (want.pinch > .8 && is.pinch < .4) return 'Move your thumb away from your index finger.'
  const out = want.thumbIn > 1.25, isOut = is.thumbIn > 1.12
  if (out && !isOut) return 'Stretch your thumb out.'
  if (!out && want.thumbIn < 1 && is.thumbIn > 1.25) return 'Fold your thumb in.'
  for (const f of [0, 1, 2]) if (want.reach[f]! > 1.55 && want.reach[f + 1]! > 1.55) {
    if (want.gaps[f]! > .42 && is.gaps[f]! < .27) return 'Spread your fingers apart.'
    if (want.gaps[f]! < .32 && is.gaps[f]! > .52) return 'Keep your fingers together.'
  }
  if (facing && Math.sign(is.front) !== Math.sign(want.front)) return 'Turn your hand around, so its other side shows.'
  return ''
}

/** Shapes the letter model knows under another name. */
const LETTER: Partial<Record<Shape, string>> = { a: 'A', fist: 'S', y: 'Y', l: 'L', r: 'R', hook: 'X', w: 'W', pair: 'V', two: 'U', pinky: 'I' }
/** Fists and crossed fingers look alike to the rules above, so only the model may pass them. */
const MODEL_ONLY = /^[AEKMNOPRSTr]$/

/** How different two hands look, from the same measurements. Which side of the hand is shown is left out. */
export function apart(a: Traits, b: Traits): number {
  const off = (x: number, y: number, most = .8) => Math.min(most, Math.abs(x - y))
  return a.reach.reduce((s, v, f) => s + off(v, b.reach[f]!), 0) + a.gaps.reduce((s, v, f) => s + off(v, b.gaps[f]!) * .7, 0)
    + off(a.thumbIn, b.thumbIn) * .7 + off(a.thumbOut, b.thumbOut) * .5 + off(a.pinch, b.pinch) * .5 + off(a.cross, b.cross) * 2
    + Math.hypot(Math.abs(a.way[0]) - Math.abs(b.way[0]), a.way[1] - b.way[1])
}
type Still = Pick<Item, 'shape' | 'pose' | 'label'>
const drawn = new WeakMap<Still, Traits>()
const drawnOf = (i: Still) => { let t = drawn.get(i); if (!t) drawn.set(i, t = traits(posed(shapeOfHand(i.shape!), i.pose))); return t }
/** The other hand of the same lesson that this one looks more like, if there is one. */
function mixedUp(is: Traits, want: Traits, others: readonly Still[]): Still | undefined {
  const mine = apart(is, want)
  return others.filter(o => {
    const other = drawnOf(o)
    // Two items can teach the same hand, or the same hand seen from behind.
    if (apart(want, other) < .15) return Math.sign(want.front) !== Math.sign(other.front) && Math.sign(is.front) !== Math.sign(want.front)
    return apart(is, other) < mine
  }).sort((a, b) => apart(is, drawnOf(a)) - apart(is, drawnOf(b)))[0]
}

export interface Verdict { ok: boolean; tip: string }
/** One hand against one still shape of a lesson. `others` are the hands taught beside it, so a neighbour is never taken for this one. */
export function checkShape(p: Points, shape: Shape, pose?: Pose, facing = false, others: readonly Still[] = []): Verdict {
  const letter = /^[A-Z]$/.test(shape) ? shape : LETTER[shape]
  if (letter && !pose) {
    const all = readSign(p), top = all[0]!
    if (top.letter === letter && top.share >= SURE) {
      const model = MODEL_ONLY.test(shape), other = mixedUp(traits(p), traits(shapeOfHand(shape)), model ? others.filter(o => !MODEL_ONLY.test(o.shape!)) : others)
      return other ? { ok: false, tip: `This looks more like ${other.label}.` } : { ok: true, tip: '' }
    }
    if (MODEL_ONLY.test(shape)) { const off = fingerOff(p, letter); return { ok: false, tip: off ? `Check your ${off}.` : 'Almost. Hold your hand straight to the camera.' } }
  }
  const goal = posed(shapeOfHand(shape), pose), tip = fault(p, goal, facing)
  if (tip) return { ok: false, tip }
  const other = mixedUp(traits(p), traits(goal), others)
  return other ? { ok: false, tip: `This looks more like ${other.label}.` } : { ok: true, tip: '' }
}

/** Where one point of a hand is in the picture. */
const at = (g: Glimpse, i: number) => [g.x + g.hand[i]![0]! * g.size, g.y + g.hand[i]![1]! * g.size] as const
const gap = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** Two-handed letters: the finger that is touched, or the fingers that lie on the palm. */
export function checkTouch(hands: readonly Glimpse[], touch: NonNullable<Item['touch']>): Verdict {
  if (hands.length < 2) return { ok: false, tip: 'Show both hands.' }
  const want = touch.on === 'tip' ? '1000' : { point: '1000', two: '1100', pair: '1100', trio: '1110' }[touch.with]
  const pairs = hands.flatMap(a => hands.filter(b => b !== a).map(b => ({ a, b }))).filter(({ b }) => fits(b.hand, '1111'))
  if (!pairs.length) return { ok: false, tip: 'Hold one hand open.' }
  const ready = pairs.filter(({ a }) => fits(a.hand, want) && (touch.on === 'tip' || touch.with !== 'two' && touch.with !== 'pair' || (traits(a.hand).gaps[0]! > .4) === (touch.with === 'pair')))
  if (!ready.length) return { ok: false, tip: touch.on === 'tip' ? 'Point with one finger of your other hand.' : 'Check the fingers of your other hand.' }
  const ok = ready.some(({ a, b }) => {
    const finger = at(a, 8)
    if (touch.on === 'palm') { const [x0, y0] = at(b, 0), [x9, y9] = at(b, 9); return gap(finger, [(x0 + x9) / 2, (y0 + y9) / 2]) < b.size * .42 }
    const gaps = [4, 8, 12, 16, 20].map(t => gap(finger, at(b, t))), near = Math.min(...gaps)
    return [4, 8, 12, 16, 20][gaps.indexOf(near)] === touch.tip && near < b.size * .28
  })
  return { ok, tip: ok ? '' : touch.on === 'tip' ? 'Touch the right fingertip.' : 'Lay your fingers on the open palm.' }
}
