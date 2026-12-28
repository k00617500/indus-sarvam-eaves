import { describe, expect, it } from 'vitest'
import { EMPTY, parseData } from '../src/core/data'
import { featured, directory } from '../src/core/directory'
import { adopt } from '../src/core/adopt'
import { countryAt, roundPin, viewport } from '../src/core/map'
import { MOST_SPOKEN } from '../src/core/places'
import { postText, readPost } from '../src/core/posts'

describe('Worldwide profiles', () => {
  it('keeps the featured collection and native searches available', () => {
    expect(featured('').slice(0,40)).toEqual(MOST_SPOKEN)
    expect(MOST_SPOKEN.filter(l => directory[l][1])).toHaveLength(30)
    expect(featured('Español')).toContain('es')
    expect(featured('Oriya')).toContain('od-IN')
    expect(featured('West Africa')).toEqual(['pcm','ha'])
  })
  it('preserves the active target in legacy profiles and deduplicates additional ones', () => {
    const read = (targets?: string[]) => parseData(JSON.stringify({ ...EMPTY, profile: { ...EMPTY.profile, target:'ja', targets } }))!.profile
    expect(read().targets).toEqual(['ja'])
    expect(read(['es','es','ja','xx']).targets).toEqual(['es','ja'])
    expect(EMPTY.profile.place).toBe('Worldwide')
  })
  it('keeps the directory usable after adopting a language without featured metadata', () => {
    expect(adopt('zu')).toBe(true)
    expect(featured('Zulu')).toContain('zu')
  })
})

describe('Offline map and posts', () => {
  it('finds pins on both sides of the equator and date line', () => {
    expect(countryAt({lat:48.85, lon:2.35})).toBe('France')
    expect(countryAt({lat:-15.8, lon:-47.9})).toBe('Brazil')
    expect(viewport({lat:90,lon:-180},4)).toMatchObject({x:0,y:0})
    expect(viewport({lat:-90,lon:180},4)).toMatchObject({x:270,y:135})
  })
  it('only exports the intended fields and rounds pins', () => {
    const pin = { lat:48.8566, lon:2.3522 }
    const post = readPost({ at:1, caption:'Today', language:'French', phrase:'Bonjour', pin, extra:'private' })!
    expect(post).not.toHaveProperty('extra')
    expect(post.pin).toEqual(roundPin(pin))
    expect(postText(post)).toContain('48.9°N')
    expect(postText(post)).not.toContain('48.8566')
    expect(readPost({ ...post, photo:'https://example.com/image' })).toBeNull()
    expect(readPost({ ...post, pin:{lat:120,lon:2} })).toBeNull()
    expect(readPost({ ...post, phrase:'', caption:' ' })).toBeNull()
  })
})
