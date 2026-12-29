import { describe, expect, it } from 'vitest'
import { clearLanguageProgress, EMPTY, focusLanguages, parseData } from '../src/core/data'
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
    expect(read(['es','fr','de','it','ja']).targets).toEqual(['es','fr','de','it','ja'])
    expect(focusLanguages('it', ['es','fr','de','ja','it'])).toEqual(['es','fr','de','ja','it'])
    expect(focusLanguages('it', ['es','fr','de','ja'])).toEqual(['es','fr','de','ja','it'])
    expect(EMPTY.profile.place).toBe('Worldwide')
  })
  it('keeps the directory usable after adopting a language without featured metadata', () => {
    expect(adopt('zu')).toBe(true)
    expect(featured('Zulu')).toContain('zu')
  })
  it('clears only the chosen language’s learning progress', () => {
    const skill = { p: .5, tries: 1, last: 1, v: 1 }
    const data = { ...EMPTY, skills: { 'it:greet0:recognise': skill, 'fr:greet0:recognise': skill }, words: { it: { ciao: 1 }, fr: { salut: 1 } }, ladder: { it: { level: 2, xp: 10, stars: { 1: 1 } }, fr: { level: 2, xp: 20, stars: { 1: 2 } } } }
    const result = clearLanguageProgress(data, 'it')
    expect(result.skills).toEqual({ 'fr:greet0:recognise': skill })
    expect(result.words).toEqual({ fr: { salut: 1 } })
    expect(Object.keys(result.ladder)).toEqual(['fr'])
    expect(result.saved).toBe(data.saved)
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
