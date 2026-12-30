import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import regions from '../src/core/regions.json'
import { drawn, LANDS, landOf, posed, shapeOfHand } from '../src/core/signLands'
import { handsAt } from '../src/core/signPhrases'

const items = LANDS.flatMap(l => l.sets.flatMap(s => s.items.map(i => ({ land: l, set: s, item: i }))))

describe('sign lessons by country', () => {
  it('has a lesson for the country of every language', () => {
    expect([...new Set(Object.values(regions))].filter(r => r !== 'us' && !landOf(r))).toEqual([])
    expect(new Set(LANDS.map(l => l.id)).size).toBe(LANDS.length)
  })
  it('names a source, or says that nothing was checked', () => {
    for (const l of LANDS) expect(drawn(l) || /no checked drawing/.test(l.note), l.country).toBe(true)
  })
  it('draws every hand with 21 real points', () => {
    for (const { land, item } of items) {
      const hands = item.spell ? item.spell.map(s => posed(shapeOfHand(s.shape!), s.pose)) : item.sign ? handsAt(item.sign, .5).map(h => h.points) : item.air ? [] : [posed(shapeOfHand(item.shape!), item.pose)]
      expect(item.sign || item.air || hands.length, land.id + item.label).toBeTruthy()
      for (const p of hands) { expect(p).toHaveLength(21); expect(p.flat().every(Number.isFinite)).toBe(true) }
    }
  })
  it('never repeats a label in one lesson, and tells how to make each shape', () => {
    for (const l of LANDS) for (const s of l.sets) expect(new Set(s.items.map(i => i.label)).size, l.id + s.name).toBe(s.items.length)
    for (const { land, item } of items) expect(item.how?.length, land.id + item.label).toBeGreaterThan(10)
  })
  it('points fingers down and sideways where the charts do', () => {
    const jp = landOf('jp')!.sets[0]!.items, of = (label: string) => { const i = jp.find(x => x.label === label)!; return posed(shapeOfHand(i.shape!), i.pose) }
    expect(of('な')[8]![1]!).toBeGreaterThan(.5)
    expect(Math.abs(of('は')[8]![0]!)).toBeGreaterThan(.5)
    expect(of('た')[4]![1]!).toBeLessThan(0)
  })
  it('touches the right fingertip for each British vowel', () => {
    landOf('gb')!.sets[0]!.items.forEach(({ sign }, i) => {
      const [right, left] = handsAt(sign!, 1), tip = right!.points[8]!, gaps = [4, 8, 12, 16, 20].map(t => Math.hypot(tip[0]! - left!.points[t]![0]!, tip[1]! - left!.points[t]![1]!))
      expect(gaps.indexOf(Math.min(...gaps))).toBe(i)
      expect(gaps[i]!).toBeLessThan(5)
    })
  })
  it('never sends a learner outside the app', () => {
    for (const f of ['app/app/signs.tsx', 'src/features/SignLand.tsx', 'src/core/signLands.ts']) expect(readFileSync(f, 'utf8')).not.toMatch(/https?:|Linking|iframe|youtu/i)
    expect(readFileSync('scripts/export.mjs', 'utf8')).not.toContain('youtube')
    for (const { id } of LANDS) expect(existsSync(`node_modules/flag-icons/flags/4x3/${id}.svg`), id).toBe(true)
  })
})
