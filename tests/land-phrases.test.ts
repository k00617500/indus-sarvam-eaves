import { expect, test } from 'vitest'
import { LANDS } from '../src/core/signLands'
import { fits, handAt, SIGNS, shows, type Glimpse, type Key, type Sign } from '../src/core/signPhrases'
import { shapeOf } from '../src/core/signs'

const items = LANDS.flatMap(l => (l.sets.find(s => s.name === 'Phrases')?.items ?? []).map(i => ({ l, i })))
const signs = items.flatMap(({ i }) => i.sign ? [i.sign] : [])
/** What the camera would see of one hand of the demo. */
const film = (keys: readonly Key[], left: boolean, s: Sign, speed = 1): Glimpse[] => { const ms = (s.ms ?? 2400) * speed
  return Array.from({ length: Math.ceil((ms + 300) / 50) }, (_, i) => { const p = handAt(keys, Math.min(1, i * 50 / ms), left, left && s.right ? 9 : s.hold).map(([x, y, z]) => ({ x: x! / 320, y: y! / 320, z: z! * 58 / 320 }))
    return { at: i * 50, hand: shapeOf(p, 1), x: p[0]!.x, y: p[0]!.y, size: Math.max(...p.map(q => Math.hypot(q.x - p[0]!.x, q.y - p[0]!.y))) } }) }
const copied = (s: Sign, speed: number) => [[s.right, false], [s.left, true]].some(([keys, left]) => keys && (g => g.some((_, i) => shows(g.slice(0, i + 1), s.look).done))(film(keys as readonly Key[], left as boolean, s, speed)))

test('almost every country has phrases, and the rest say so', () => { expect(LANDS.filter(l => !l.sets.some(s => s.name === 'Phrases')).map(l => l.id)).toEqual(['hk', 'gr']); for (const l of LANDS) if (l.id !== 'hk' && l.id !== 'gr') expect(l.phrases, l.id).toBeTruthy() })
test('phrases never move the sets that progress was saved for', () => { for (const l of LANDS) expect(l.sets.findIndex(s => s.name === 'Phrases'), l.id).toBe(l.id === 'hk' || l.id === 'gr' ? -1 : l.sets.length - 1) })
test('every phrase is a moving demo with its own id', () => { for (const { l, i } of items) expect(!!i.sign || i.spell?.every(s => s?.shape), l.id + i.label).toBe(true); expect(new Set(signs.map(s => s.id)).size).toBe(signs.length) })
test('no American sign is reused by its drawing', () => { const asl = new Set(SIGNS.map(s => s.right)); expect(signs.filter(s => asl.has(s.right)).map(s => s.id)).toEqual([]) })
test('hands stay in the picture', () => { const out: string[] = []
  for (const s of signs) for (const [keys, left] of [[s.right, false], [s.left, true]] as const) if (keys) { expect(keys[0]![0], s.id).toBe(0); expect(keys.every((k, n) => !n || k[0] > keys[n - 1]![0]), s.id).toBe(true); for (let t = 0; t <= 1; t += .1) for (const [x, y] of handAt(keys, t, left, left && s.right ? 9 : s.hold)) if (!(x! > 0 && x! < 320 && y! > -10 && y! < 320)) out.push(s.id) }
  expect([...new Set(out)]).toEqual([]) })
test.each([1, 1.7])('copying the demo passes the camera check, %s times slower', speed => { expect(signs.filter(s => !copied(s, speed)).map(s => s.id)).toEqual([]) })
test('a hand that only holds still passes nothing that moves', () => { expect(signs.filter(s => s.look.move !== 'still' && s.right).filter(s => { const one = film(s.right!, false, s)[0]!; const g = Array.from({ length: 50 }, (_, i) => ({ ...one, at: i * 50 })); return g.some((_, i) => shows(g.slice(0, i + 1), s.look).done) }).map(s => s.id)).toEqual([]) })
test('the first hand shape is the one that is asked for', () => { expect(signs.filter(s => s.right && s.look.move !== 'still' && !fits(film(s.right, false, s)[0]!.hand, s.look.from)).map(s => s.id)).toEqual([]) })
