import { expect, it } from 'vitest'
import { checkShape, checkTouch, fault, traits } from '../src/core/handCheck'
import { LANDS, posed, shapeOfHand, type Item } from '../src/core/signLands'
import { handsAt, type Glimpse } from '../src/core/signPhrases'
import type { Points } from '../src/core/signs'

const still = LANDS.flatMap(l => l.sets.flatMap(s => s.items.filter(i => i.shape).map(i => ({ key: `${l.id} ${s.name} ${i.label}`, i }))))
const hand = (i: Item): Points => posed(shapeOfHand(i.shape!), i.pose)
/** A tracker is never exact. */
const shaky = (p: Points, by: number, seed: number): Points => { let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - .5) * 2 * by; return p.map(q => q.map(v => v + r())) }

it('accepts every shape it teaches', () => { expect(still.filter(({ i }) => !checkShape(hand(i), i.shape!, i.pose, !!i.pose).ok).map(x => x.key + ': ' + checkShape(hand(x.i), x.i.shape!, x.i.pose).tip)).toEqual([]) })
it('still accepts nearly all of them when the picture shakes', () => {
  const tries = still.flatMap(({ i }) => [1, 2, 3].map(n => checkShape(shaky(hand(i), .025, n * 97), i.shape!, i.pose).ok))
  expect(tries.filter(Boolean).length / tries.length).toBeGreaterThan(.93)
})
it('does not accept a clearly different hand', () => {
  const wrong: string[] = []
  for (const a of ['point', 'two', 'trio', 'five', 'fist', 'pinky', 'horns', 'l', 'y', 'thumb', 'last'] as const) for (const b of ['point', 'two', 'trio', 'five', 'fist', 'pinky', 'horns', 'l', 'y', 'thumb', 'last'] as const) if (a !== b && checkShape(shapeOfHand(a), b).ok) wrong.push(`${a} as ${b}`)
  expect(wrong).toEqual([])
})
it('tells a hand that points down from one that points up', () => {
  expect(checkShape(shapeOfHand('two'), 'two', [180, 180]).tip).toBe('Point your hand down.')
  expect(checkShape(shapeOfHand('two'), 'two', [90, 180]).tip).toBe('Point your hand sideways.')
})
it('says what to change', () => {
  expect(fault(shapeOfHand('point'), shapeOfHand('two'))).toBe('Straighten your middle finger.')
  expect(fault(shapeOfHand('five'), shapeOfHand('trio'))).toBe('Fold your little finger.')
  expect(traits(shapeOfHand('flat')).way[1]).toBeLessThan(-.9)
})
it('sees which side of the hand is shown', () => { const back = posed(shapeOfHand('point'), [0, 180]); expect(fault(back, shapeOfHand('point'), true)).toMatch(/Turn your hand/); expect(fault(back, back, true)).toBe('') })
it('checks where two hands meet', () => {
  const items = LANDS.find(l => l.id === 'gb')!.sets.flatMap(s => s.items).filter(i => i.touch)
  const seen = (i: Item, t: number): Glimpse[] => handsAt(i.sign!, t).map(h => { const w = h.points[0]!, size = Math.max(...h.points.map(q => Math.hypot(q[0]! - w[0]!, q[1]! - w[1]!))); return { at: 0, x: w[0]!, y: w[1]!, size, hand: h.points.map(q => q.map((v, k) => (v - (k < 2 ? w[k]! : 0)) / size)) } })
  for (const i of items) {
    expect(checkTouch(seen(i, 1), i.touch!), i.label).toEqual({ ok: true, tip: '' })
    for (const other of items) if (other !== i && other.touch!.on === 'tip' && i.touch!.on === 'tip') expect(checkTouch(seen(i, 1), other.touch!).ok, i.label + other.label).toBe(false)
    expect(checkTouch(seen(i, 1).slice(0, 1), i.touch!).tip).toBe('Show both hands.')
  }
})

const beside = (l: (typeof LANDS)[number]) => l.sets.map(s => s.items.filter(i => i.shape))
const same = (a: Item, b: Item) => (a.shape === b.shape && String(a.pose) === String(b.pose)) || a.label === b.label
it('never takes one hand of a lesson for another one', () => {
  const wrong = new Set<string>(), missed = new Set<string>()
  for (const l of LANDS) for (const set of beside(l)) for (const a of set) for (const b of set) {
    const back = b.pose?.[0] === 0 && b.pose[1] === 180, ok = checkShape(hand(a), b.shape!, b.pose, back, set).ok
    if (a === b && !ok) missed.add(`${l.id} ${a.label}: ` + checkShape(hand(a), b.shape!, b.pose, back, set).tip)
    if (!same(a, b) && ok) wrong.add(`${l.id} ${a.label} as ${b.label}`)
  }
  expect([...missed]).toEqual([]); expect([...wrong]).toEqual([])
})
it('still accepts nearly every right hand beside the others when the picture shakes', () => {
  const tries = LANDS.flatMap(l => beside(l).flatMap(set => set.flatMap(i => [1, 2, 3].map(n => checkShape(shaky(hand(i), .025, n * 97), i.shape!, i.pose, false, set).ok))))
  expect(tries.filter(Boolean).length / tries.length).toBeGreaterThan(.9)
})
it('tells two fingers together from two fingers apart on the palm', () => {
  const [n, v] = (['two', 'pair'] as const).map(w => LANDS.find(l => l.id === 'gb')!.sets.flatMap(s => s.items).find(i => i.touch?.on === 'palm' && i.touch.with === w)!)
  const seen = (i: Item): Glimpse[] => handsAt(i.sign!, 1).map(h => { const w = h.points[0]!, size = Math.max(...h.points.map(q => Math.hypot(q[0]! - w[0]!, q[1]! - w[1]!))); return { at: 0, x: w[0]!, y: w[1]!, size, hand: h.points.map(q => q.map((x, k) => (x - (k < 2 ? w[k]! : 0)) / size)) } })
  expect(checkTouch(seen(n!), v!.touch!).ok).toBe(false); expect(checkTouch(seen(v!), n!.touch!).ok).toBe(false)
})
