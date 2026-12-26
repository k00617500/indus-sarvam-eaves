import { expect, test } from 'vitest'
import { adopt } from '../src/core/adopt'
import { CITIES, findCities, priorFor } from '../src/core/cities'
import { nameOf } from '../src/core/languages'
import { PINS } from '../src/motion/pins'

test('every city has a real place and a language Eaves can open', () => {
  expect(CITIES.length).toBeGreaterThan(1200)
  for (const c of CITIES) { expect(Math.abs(c.lat)).toBeLessThanOrEqual(90); expect(Math.abs(c.lon)).toBeLessThanOrEqual(180); expect(nameOf(c.lang), c.city).toBeTruthy(); expect(adopt(c.lang), c.city).toBe(true) }
})
test('search by city, country and language, with or without accents', () => {
  expect(findCities('sao paulo')[0]!.city).toBe('São Paulo')
  expect(findCities('kenya').some(c => c.city === 'Nairobi')).toBe(true)
  expect(findCities('cebuano').some(c => c.city === 'Cebu City')).toBe(true)
  expect(Object.keys(priorFor('Kampala, Uganda'))).toContain(findCities('kampala')[0]!.lang)
})
test('regional languages follow the region', () => {
  const lang = (n: string) => CITIES.find(c => c.city === n)!.lang
  expect([lang('Mumbai'), lang('Chennai'), lang('Kolkata'), lang('Cebu City'), lang('Montréal')]).toEqual(['mr-IN', 'ta-IN', 'bn-IN', 'ceb', 'fr'])
})
test('the globe has a greeting on every pin', () => { expect(PINS.length).toBeGreaterThan(60); for (const p of PINS) expect(p.hello).toBeTruthy() })
