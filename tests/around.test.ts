import { describe, expect, it } from 'vitest'
import { around } from '../src/core/around'

describe('around', () => {
  it('knows the local language first, with others to choose', () => {
    const iloilo = around({ lat: 10.72, lon: 122.56 })!
    expect(iloilo.country).toBe('Philippines')
    expect(iloilo.langs[0]).toBe('hil')
    expect(iloilo.langs.length).toBeGreaterThan(2)
    expect(iloilo.recorded).toBeGreaterThan(100)
    expect(around({ lat: 13.08, lon: 80.27 })!.langs[0]).toBe('ta-IN')
  })
  it('says nothing far out at sea', () => { expect(around({ lat: -40, lon: -130 })).toBeNull() })
})
