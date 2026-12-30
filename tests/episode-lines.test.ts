import { describe, expect, it } from 'vitest'
import { LANGUAGES, type Lang } from '../src/core/places'
import { castFor, hostVoice, hostsFor } from '../src/content/cast'
import { builtIn, linesOf } from '../src/content/episodeText'
import { episodes } from '../src/content/episodes'
import { pitchFor, soundsLike } from '../src/core/deviceVoice'
import { kindOf } from '../src/core/voices'

const codes = Object.keys(LANGUAGES) as Lang[]
describe('built-in audiobook scripts', () => {
  it.each(codes)('%s has every line of every episode', async code => {
    const lines = await linesOf(code)
    expect(lines).toHaveLength(episodes.length)
    for (const turns of lines) {
      expect(turns).toHaveLength(10)
      expect(turns!.every(t => t.trim().length > 0 && t.length <= 400)).toBe(true)
    }
  })
  it('puts two languages together, with the meaning in the listener’s own', async () => {
    const it = (await builtIn('en', 'hi-IN', 2))!
    expect(it.languages.slice(0, 4)).toEqual(['en', 'hi-IN', 'en', 'hi-IN'])
    expect(it.turns[1]).toMatch(/\p{Script=Devanagari}/u)
    expect(it.meanings![1]).toBe('Excuse me, is this seat free?')
  })
  it('has nothing for a language without a script', async () => expect(await builtIn('en', 'zu', 0)).toBeUndefined())
})
describe('voices follow the names', () => {
  it.each([...codes, 'zu', 'eu', 'mi', 'xh'])('%s: the woman is heard as a woman and the man as a man', code => {
    expect(kindOf(hostVoice(code, 0))).toBe('woman')
    expect(kindOf(hostVoice(code, 1))).toBe('man')
    // The first host is the woman of the home language and the second the man of the target.
    expect(hostsFor(code, 'fr')[0]).toBe(castFor(code)[0])
    expect(hostsFor('fr', code)[1]).toBe(castFor(code)[1])
  })
  it('knows the device voices it can choose from', () => {
    expect(soundsLike('Microsoft Zira - English (United States)')).toBe('woman')
    expect(soundsLike('Microsoft David - English (United States)')).toBe('man')
    expect(soundsLike('Google UK English Female')).toBe('woman')
    expect(pitchFor('Microsoft David', 'man')).toBe(1)
    expect(pitchFor('Google français', 'man')).toBeLessThan(1)
  })
})

it('gives the server the same episodes as the app, for every language', async () => {
  const { LINES } = await import('../worker/episodeLines')
  expect(Object.keys(LINES).sort()).toEqual(Object.keys(LANGUAGES).sort())
  expect(LINES['hi-IN']).toEqual(await linesOf('hi-IN'))
})
