import { describe, expect, it } from 'vitest'
import { demoData, demoPosts, PERSONAS } from '../src/core/demoData'
import { parseData } from '../src/core/data'
import { CITIES } from '../src/core/cities'
import { readPost } from '../src/core/posts'

describe('demo accounts', () => {
  it('are five, each with its own PIN, name, language and town', () => {
    expect(PERSONAS.map(p => [p.pin, p.target])).toEqual([['1234', 'en'], ['1111', 'en'], ['2222', 'es'], ['3333', 'hi-IN'], ['4444', 'ja']])
    for (const key of ['name', 'handle', 'place'] as const) expect(new Set(PERSONAS.map(p => p[key])).size).toBe(5)
    for (const p of PERSONAS) expect(CITIES.some(c => `${c.city}, ${c.country}` === p.place), p.place).toBe(true)
  })
  it('have something for every module, and survive saving and loading', () => {
    const now = Date.UTC(2026, 11, 26, 12)
    for (const who of PERSONAS) {
      const made = demoData(now, who), back = parseData(JSON.stringify(made))!
      for (const key of ['attempts', 'saved', 'history', 'taught', 'spots', 'visited', 'signs', 'heard'] as const) { expect(back[key].length, key).toBeGreaterThan(0); expect(back[key].length, key).toBe(made[key].length) }
      for (const key of ['skills', 'scenes', 'coach', 'days', 'ladder', 'words', 'fixes'] as const) expect(Object.keys(back[key]).length, key).toBe(Object.keys(made[key]).length)
      expect(back.profile).toMatchObject({ name: who.name, handle: who.handle, target: who.target, place: who.place })
      expect(demoPosts(now, who).map(readPost).every(Boolean)).toBe(true)
    }
  })
})
