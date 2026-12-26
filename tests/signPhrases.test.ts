import { expect, test } from 'vitest'
import { SCENE_IDS } from '../src/content/phrases'
import { draws, fits, FORMS, formed, follow, handAt, SIGNS, shows, TRACE, turns, type FormName, type Glimpse, type Sign } from '../src/core/signPhrases'
import { shapeOf, typicalHand } from '../src/core/signs'

/** What the camera would see of the demo's main hand, with a short rest at the end. `gap` is the time between pictures. */
const film = (s: Sign, speed = 1, gap = 50): Glimpse[] => { const keys = s.right ?? s.left!, ms = (s.ms ?? 2400) * speed
  return Array.from({ length: Math.ceil((ms + 300) / gap) }, (_, i) => { const p = handAt(keys, Math.min(1, i * gap / ms), !s.right, s.hold).map(([x, y, z]) => ({ x: x! / 320, y: y! / 320, z: z! * 58 / 320 }))
    return { at: i * gap, hand: shapeOf(p, 1), x: p[0]!.x, y: p[0]!.y, size: Math.max(...p.map(q => Math.hypot(q.x - p[0]!.x, q.y - p[0]!.y))) } }) }
const passes = (g: Glimpse[], s: Sign) => g.some((_, i) => shows(g.slice(0, i + 1), s.look).done)

test('every scene has signs and every id is safe to save', () => {
  for (const scene of SCENE_IDS) expect(SIGNS.filter(s => s.scene === scene).length).toBeGreaterThanOrEqual(3)
  expect(new Set(SIGNS.map(s => s.id)).size).toBe(SIGNS.length)
  for (const s of SIGNS) expect('p:self-' + s.id).toMatch(/^p:[a-z0-9-]{2,30}$/)
})
test('hands stay in the picture with real numbers', () => {
  for (const s of SIGNS) for (const [keys, left] of [[s.right, false], [s.left, true]] as const) if (keys) for (let t = 0; t <= 1; t += .1)
    for (const [x, y] of handAt(keys, t, left, s.hold)) { expect(x!, s.id).toBeGreaterThan(10); expect(x!, s.id).toBeLessThan(310); expect(y!, s.id).toBeGreaterThan(-5); expect(y!, s.id).toBeLessThan(310) }
})
test('hand shapes are read as they were made', () => {
  for (const f of Object.keys(FORMS) as FormName[]) expect(formed(f).length).toBe(21)
  for (const [f, want] of [['five', '1111'], ['flat', '1111'], ['fist', '0000'], ['point', '1000'], ['two', '1100'], ['w', '1110'], ['y', '0001'], ['fly', '1001'], ['pinch', 'O'], ['snap', 'O']] as const) expect(fits(formed(f), want), f).toBe(true)
  expect(fits(formed('fist'), '1111')).toBe(false); expect(fits(formed('five'), '0000')).toBe(false); expect(fits(formed('five'), 'O')).toBe(false)
})
test('real hands of volunteers fit too', () => { expect(fits(typicalHand('B')!, '1111')).toBe(true); expect(fits(typicalHand('I')!, '0001')).toBe(true); expect(fits(typicalHand('S')!, '1111')).toBe(false) })
test.each([1, 1.7])('copying the demo completes the sign, %s times slower', speed => { expect(SIGNS.filter(s => !passes(film(s, speed), s)).map(s => s.id)).toEqual([]) })
test('a still hand completes nothing that moves', () => {
  for (const s of SIGNS.filter(s => s.look.move !== 'still')) { const one = film(s)[0]!; expect(passes(Array.from({ length: 50 }, (_, i) => ({ ...one, at: i * 50 })), s), s.id).toBe(false) }
})
test('the wrong hand shape does not pass', () => { const yes = SIGNS.find(s => s.id === 'yes')!, bye = SIGNS.find(s => s.id === 'bye')!; expect(passes(film(bye), yes)).toBe(false) })
/** The hand of a sign at its start, moved along a path given in hand lengths. */
const carried = (s: Sign, ms: number, to: (t: number) => readonly [number, number], end = false): Glimpse[] => { const all = film(s), one = all[end ? all.length - 1 : 0]!; return Array.from({ length: ms / 50 }, (_, i) => { const [x, y] = to(i * 50); return { ...one, at: i * 50, x: one.x + x * one.size, y: one.y + y * one.size } }) }
const moving = SIGNS.filter(s => s.look.move !== 'still')
test('lifting a ready hand into view is not a sign', () => { for (const end of [false, true]) expect(moving.filter(s => passes(carried(s, 3000, t => [0, Math.max(0, 1.5 - t / 300)], end), s)).map(s => s.id)).toEqual([]) })
test('dropping a hand out of view is not a sign', () => { for (const end of [false, true]) expect(moving.filter(s => passes(carried(s, 1500, t => [0, Math.max(0, (t - 1000) / 300)], end), s)).map(s => s.id)).toEqual([]) })
test('a hand that sways a little is not a sign', () => { expect(moving.filter(s => passes(carried(s, 6000, t => [Math.sin(t / 160) * .115, Math.cos(t / 210) * .115]), s)).map(s => s.id)).toEqual([]) })
test('left and right are not mixed up', () => { const l = SIGNS.find(s => s.id === 'left')!, r = SIGNS.find(s => s.id === 'right')!; expect(passes(film(l), { ...r, look: { ...r.look, from: 'xxxx' } })).toBe(false); expect(passes(film(r), { ...l, look: { ...l.look, from: 'xxxx' } })).toBe(false) })
test('two still hands stay two hands, whatever order they come in', () => {
  const a = film(SIGNS[0]!)[0]!; let tracks: Glimpse[][] = []
  for (let i = 0; i < 40; i++) { const at = i * 50, two = [{ ...a, at, x: .3 }, { ...a, at, x: .6 }]; tracks = follow(tracks, i % 2 ? two : [...two].reverse(), at) }
  expect(tracks.length).toBe(2); for (const t of tracks) { expect(t.length).toBe(40); expect(new Set(t.map(g => g.x)).size).toBe(1) }
  expect(follow(tracks, [], 2600)).toEqual([])
})
const drawing = (l: 'J' | 'Z', line: readonly (readonly [number, number])[], speed = 1) => { const hand = l === 'Z' ? formed('point') : typicalHand('I')!
  return Array.from({ length: Math.round(46 * speed) }, (_, i) => { const k = Math.max(0, Math.min(1, (i / speed - 8) / 30)) * (line.length - 1), n = Math.min(line.length - 2, Math.floor(k)), a = line[n]!, b = line[n + 1]!
    return { at: i * 50, hand, size: .3, x: .5 + (a[0] + (b[0] - a[0]) * (k - n)) * .3, y: .4 + (a[1] + (b[1] - a[1]) * (k - n)) * .3 } }) }
test('J and Z need the drawing', () => {
  for (const l of ['J', 'Z'] as const) {
    for (const flip of [1, -1]) expect(draws(drawing(l, TRACE[l].map(([x, y]) => [x * flip, y])), l).done, l).toBe(true)
    expect(draws(drawing(l, [[0, 0], [0, 0]]), l).done, l).toBe(false)
    expect(draws(drawing(l, [[0, 0], [.4, .6]]), l).done, l).toBe(false)
    expect(draws(drawing(l, [[0, 0], [0, .7]]), l).done, l).toBe(false)
  }
})
test('counts turns, not shaking', () => { expect(turns([0, .5, 0, .5], .1)).toEqual([1, 2]); expect(turns([0, .02, 0, .03, 0], .1)).toEqual([]) })
/** Every moment is checked, the way the camera does it. */
const ever = (g: Glimpse[], l: 'J' | 'Z') => g.some((_, i) => draws(g.slice(0, i + 1), l).done)
test('other letters drawn in the air are not a J', () => {
  for (const line of [[[0, 0], [.25, .6], [.5, 0]], [[0, 0], [0, .6], [.4, .6], [.4, 0]], [[0, 0], [0, .6], [0, 0], [.4, .6], [.4, 0]]] as const) for (const flip of [1, -1]) for (const speed of [1, 2]) expect(ever(drawing('J', line.map(([x, y]) => [x * flip, y] as const), speed), 'J')).toBe(false)
  expect(ever(drawing('J', TRACE.J, 1.7), 'J')).toBe(true)
})
test('a hand lost for a picture does not swap with the other one', () => {
  const a = film(SIGNS[0]!)[0]!
  for (const gap of [.3, .6, .75, 1.2]) for (const lost of [0, 1]) { let tracks: Glimpse[][] = []
    for (let i = 0; i < 60; i++) { const at = i * 50, two = [{ ...a, at, x: .4 }, { ...a, at, x: .4 + gap * a.size }]; tracks = follow(tracks, i % 15 === 9 ? [two[1 - lost]!] : two, at); for (const t of tracks) expect(new Set(t.map(g => g.x)).size, `${gap} ${lost}`).toBe(1) } }
})
/** One picture in every so many of a film made at 10 ms. */
const sampled = (g: Glimpse[], gap: number) => g.filter(x => x.at % gap < 10)
test.each([33, 50, 66, 83, 100, 110, 125])('signs can be finished with a picture every %s ms', gap => {
  expect(SIGNS.filter(s => !passes(film(s, 1, gap), s)).map(s => s.id)).toEqual([])
  for (const l of ['J', 'Z'] as const) { const full = drawing(l, TRACE[l], 1.7), long = Array.from({ length: 480 }, (_, i) => ({ ...full[Math.min(full.length - 1, Math.floor(i / 5))]!, at: i * 10 })); expect(ever(sampled(long, gap), l), l).toBe(true) }
})
test.each([83, 100, 125])('a slow camera does not make a sign of nothing, %s ms', gap => {
  const slow = (to: (t: number) => readonly [number, number], ms: number) => moving.filter(s => passes(sampled(carried(s, ms, to).flatMap(g => [0, 10, 20, 30, 40].map(d => ({ ...g, at: g.at + d }))), gap), s)).map(s => s.id)
  expect(slow(t => [0, Math.max(0, 1.5 - t / 300)], 3000)).toEqual([])
  expect(slow(t => [0, Math.max(0, (t - 1000) / 300)], 1500)).toEqual([])
  expect(slow(t => [Math.sin(t / 160) * .115, Math.cos(t / 210) * .115], 6000)).toEqual([])
})
/** A steady start pose, seen by a tracker that is never quite sure. The noise is the same on every run. */
const held = (s: Sign, gap: number, noise: number, jumps: readonly number[] = [], seed = 7): Glimpse[] => {
  let n = seed; const rnd = () => { n = (n * 16807) % 2147483647; return n / 2147483647 }, bell = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73
  const first = film(s, 1, 50)[0]!
  return Array.from({ length: Math.round(6000 / gap) }, (_, i) => ({ ...first, at: i * gap, x: first.x + (jumps.includes(i) ? .3 * first.size : 0), y: first.y + (jumps.includes(i) ? .3 * first.size : 0), hand: first.hand.map(([x, y, z]) => [x! + bell() * noise, y! + bell() * noise, z! + bell() * noise * 2]) as unknown as Glimpse['hand'] }))
}
const going = SIGNS.filter(s => film(s)[0] && !['still'].includes(s.look.move))
test.each([50, 83, 91, 100, 125])('two jumpy pictures are not a sign, %s ms', gap => { expect(going.filter(s => passes(held(s, gap, 0, [30, 30 + Math.round(1000 / gap)]), s)).map(s => s.id)).toEqual([]) })
test.each([50, 66, 83, 100, 125])('a still hand with a shaky tracker is not a sign, %s ms', gap => { expect(going.filter(s => [3, 7, 11].some(seed => passes(held(s, gap, .02, [], seed), s))).map(s => s.id)).toEqual([]) }, 20_000)
