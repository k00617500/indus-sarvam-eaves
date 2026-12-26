import { describe, expect, it } from 'vitest'
import { fromBackup, toCsv } from '../src/core/csv'
import { isolate } from '../src/core/clip'
import { EMPTY } from '../src/core/data'
import { fromFix, spokenAt, whereabouts } from '../src/core/whereabouts'

describe('where a person is', () => {
  it('names the three languages people speak in the street', () => {
    expect(spokenAt('PH')).toEqual(['tl', 'en', 'ceb'])
    expect(spokenAt('IN', 'Pushkar Rajasthan')[0]).toBe('hi-IN')
    expect(spokenAt('IN', 'Chennai')[0]).toBe('ta-IN')
    expect(spokenAt('JP')[0]).toBe('ja')
  })
  it('puts a name in the photo before the position, and the heard language before the position', () => {
    const seen = { city: 'Pushkar', region: 'Rajasthan', country: 'IN', clue: 'Pushkar' }, fix = { lat: 14.6, lon: 121 }
    expect(whereabouts({ seen, fix, heard: 'hi-IN' })).toMatchObject({ by: 'photo', place: 'Pushkar, India' })
    expect(whereabouts({ fix, heard: 'hi-IN' })).toMatchObject({ by: 'language', country: 'IN', now: 'Philippines' })
    expect(whereabouts({ fix, heard: 'ceb' })).toMatchObject({ by: 'gps', country: 'PH' })
    expect(whereabouts({ heard: 'tl' })).toMatchObject({ by: 'language', country: 'PH' })
    expect(whereabouts({})).toBeNull()
  })
  it('finds a country from a position', () => expect(fromFix({ lat: 35.68, lon: 139.7 })?.country).toBe('JP'))
})
describe('cleaning a recording', () => {
  it('keeps the voice and turns the gaps down', () => {
    const rate = 16000, input = new Float32Array(rate * 3)
    for (let i = 0; i < input.length; i++) input[i] = Math.sin(i * 12.9898) * .01 + (i > rate && i < rate * 2 ? Math.sin(i * 2 * Math.PI * 220 / rate) * .3 * (1 + Math.sin(i / 900)) / 2 : 0)
    const { cleaned, samples } = isolate(input, rate)
    expect(samples.length).toBe(input.length)
    expect(cleaned.voice).toBeGreaterThan(.8); expect(cleaned.voice).toBeLessThan(2)
  })
})
describe('the CSV backup', () => it('comes back exactly the same', () => {
  const d = { ...EMPTY, days: { '2026-12-26': { xp: 5, done: ['a'] } } }
  expect((fromBackup(toCsv(d)) as typeof d).days).toEqual(d.days)
}))
