import { isIndian } from '../src/core/places'
import { LANGUAGES, MOST_SPOKEN, NATIVE_NAMES } from '../src/core/places'
import { addFix, usualFix } from '../src/core/fixes'
import { nameOf } from '../src/core/languages'
import { HEARD, searchWorld, WORLD } from '../src/core/world'
import { describe, expect, it } from 'vitest'
import { denoise, toWav } from '../src/core/denoise'
import { PACK_LANGS, PACKS, PHRASES, SCENE_IDS } from '../src/content/phrases'
import { EMPTY, parseData } from '../src/core/data'
import { detectScript } from '../src/core/script'
import { SPOTS } from '../src/core/places'
import { BKT, believe, countWords, nearest, pickScene, seeded as rng, similarity, streak, topWords, trace, type SceneInfo } from '../src/core/learn'

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647

describe('noise removal', () => {
  const rate = 16000, random = seeded(5)
  const speech = Float32Array.from({ length: rate * 2 }, (_, i) =>
    i > rate / 2 && i < rate * 1.5 ? 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate) : 0)
  const noisy = speech.map(v => v + (random() - 0.5) * 0.1)
  const error = (a: Float32Array, from = 0, to = a.length) =>
    a.slice(from, to).reduce((s, v, i) => s + (v - speech[from + i]!) ** 2, 0)
  it('takes out most of the hiss and keeps the tone', () => {
    const out = denoise(noisy)
    expect(out.length).toBe(noisy.length)
    expect(error(out, 0, rate / 2)).toBeLessThan(error(noisy, 0, rate / 2) * 0.2)
    expect(error(out)).toBeLessThan(error(noisy) * 0.5)
  })
  it('writes a WAV header', () => {
    const bytes = new Uint8Array(toWav(new Float32Array(10), rate))
    expect(bytes.length).toBe(64)
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('RIFF')
  })
})

describe('language belief', () => {
  const langs = ['hi-IN', 'ta-IN', 'kn-IN'] as const
  it('starts from the place and follows the evidence', () => {
    const prior = { 'kn-IN': 0.6, 'hi-IN': 0.2 }
    expect(believe(prior, langs, [])[0]!.lang).toBe('kn-IN')
    const after = believe(prior, langs, [{ language: 'ta-IN', probability: 0.95 }, { language: 'ta-IN', probability: 0.9 }])
    expect(after[0]!.lang).toBe('ta-IN')
    expect(after.reduce((a, b) => a + b.p, 0)).toBeCloseTo(1)
  })
})

describe('learning', () => {
  it('follows the Bayesian Knowledge Tracing formula', () => {
    // prior .2: right = .18/(.18+.16), then add the chance of learning
    const right = 0.18 / (0.18 + 0.16), wrong = 0.02 / (0.02 + 0.64)
    expect(trace(BKT.start, true)).toBeCloseTo(right + (1 - right) * 0.12, 10)
    expect(trace(BKT.start, false)).toBeCloseTo(wrong + (1 - wrong) * 0.12, 10)
  })
  it('stays a probability at the edges and with bad input', () => {
    for (const p of [0, 1, -3, 9, NaN]) for (const ok of [true, false]) {
      expect(trace(p, ok)).toBeGreaterThanOrEqual(0)
      expect(trace(p, ok)).toBeLessThanOrEqual(1)
    }
  })
  const scene = (name: 'a' | 'b', extra: Partial<SceneInfo<'a' | 'b'>> = {}): SceneInfo<'a' | 'b'> => ({ scene: name, due: 0, total: 6, goal: false, last: false, ...extra })
  const count = (info: SceneInfo<'a' | 'b'>[], posteriors = {}) => {
    const random = rng(11), seen = { a: 0, b: 0 }
    for (let i = 0; i < 500; i++) seen[pickScene(info, posteriors, random)]++
    return seen
  }
  it('mostly picks the weakest scene', () => {
    expect(count([scene('a'), scene('b')], { a: { a: 10, b: 2 }, b: { a: 2, b: 10 } }).b).toBeGreaterThan(480)
  })
  it('leans toward goals and due phrases, away from the scene just done', () => {
    expect(count([scene('a'), scene('b', { goal: true })]).b).toBeGreaterThan(300)
    expect(count([scene('a'), scene('b', { due: 5 })]).b).toBeGreaterThan(350)
    expect(count([scene('a', { last: true }), scene('b')]).b).toBeGreaterThan(350)
  })
  it('repeats with the same seed', () => {
    const run = () => { const r = rng(3); return Array.from({ length: 20 }, () => pickScene([scene('a'), scene('b')], {}, r)).join('') }
    expect(run()).toBe(run())
  })
  it('scores speech against the phrase in any script', () => {
    expect(similarity('यह कितने का है', 'यह कितने का है?')).toBe(1)
    expect(similarity('यह कितना है', 'यह कितने का है?')).toBeGreaterThan(0.6)
    expect(similarity('नमस्ते', 'யார்')).toBe(0)
  })
  it('keeps count of words heard', () => {
    const counts = countWords(countWords({}, 'कितना पैसा'), 'पैसा दो')
    expect(topWords(counts)).toEqual([['पैसा', 2]])
  })
  it('has every built-in phrase in every pack, in the right script', () => {
    expect(SCENE_IDS.every(id => PHRASES.filter(p => p.scene === id).length >= 4)).toBe(true)
    for (const lang of PACK_LANGS.filter(isIndian)) for (const p of PHRASES) {
      const line = PACKS[lang]![p.id]!
      expect(line.roman.length, `${lang} ${p.id}`).toBeGreaterThan(1)
      expect(detectScript(line.native)!.langs, `${lang} ${p.id}`).toContain(lang)
    }
  })
  it('keeps the worldwide payment question aligned across built-in packs', () => {
    const phrase = PHRASES.find(p => p.en === 'How can I pay?')!
    expect(phrase).toBeDefined()
    for (const lang of PACK_LANGS) {
      expect(PACKS[lang]?.[phrase.id]?.native, lang).toBeTruthy()
      expect(PACKS[lang]?.[phrase.id]?.native, lang).not.toMatch(/UPI|यूपीआई|یو پی آئی/i)
    }
  })
})

describe('scripts and saved data', () => {
  it('names the script without claiming the language', () => {
    expect(detectScript('कहाँ है')!.langs).toEqual(['hi-IN', 'mr-IN'])
    expect(detectScript('EXIT')!.langs).toEqual([])
    expect(detectScript('123 !')).toBeNull()
  })
  it('rejects files that are not our data and drops broken entries', () => {
    expect(parseData('{"a":1}')).toBeNull()
    expect(parseData('not json')).toBeNull()
    const d = parseData(JSON.stringify({ ...EMPTY, saved: [{ native: 1 }], profile: { ...EMPTY.profile, place: 'Mars', target: 'xx' } }))!
    expect(d.saved).toEqual([])
    expect(d.profile.place).toBe('Worldwide')
    expect(d.profile.target).toBe('')
    expect(parseData(JSON.stringify(EMPTY))).toEqual(EMPTY)
    for (const theme of ['light', 'system', 'dark']) {
      expect(parseData(JSON.stringify({ ...EMPTY, theme }))?.theme).toBe('dark')
    }
    // A full day of play survives a reload.
    const days = { "2026-12-26": { xp: 340, done: ["play", "catch", "drill"], best: 120, caught: true } }
    expect(parseData(JSON.stringify({ ...EMPTY, days }))!.days).toEqual(days)
  })
})

describe('place and streak', () => {
  it('finds the nearest known city from GPS', () => {
    expect(nearest(SPOTS, 13.0, 80.2).spot.place).toBe('Chennai (Tamil Nadu)')
    expect(nearest(SPOTS, 14.6, 121.0).km).toBeGreaterThan(400)
  })
  it('counts days in a row', () => {
    expect(streak(['2026-12-23', '2026-12-24', '2026-12-25'], '2026-12-25')).toBe(3)
    expect(streak(['2026-12-23', '2026-12-24'], '2026-12-25')).toBe(2)
    expect(streak(['2026-12-20'], '2026-12-25')).toBe(0)
  })
})

describe('world catalogue and corrections', () => {
  it('holds the world\'s languages and finds them by name, code and country', () => {
    expect(WORLD.length).toBeGreaterThan(7000)
    for (const iso of Object.keys(HEARD)) expect(WORLD.some(l => l.iso === iso), iso).toBe(true)
    expect(searchWorld('tagalog').rows[0]!.iso).toBe('tgl')
    expect(searchWorld('ceb').rows.some(l => l.name === 'Cebuano')).toBe(true)
    expect(searchWorld('kenya').total).toBeGreaterThan(30)
  })
  it('names every language Sarvam hears', () => {
    for (const code of Object.values(HEARD)) expect(nameOf(code), code).toBeTruthy()
  })
  it('remembers the most common correction', () => {
    const fixes = addFix(addFix(addFix({}, 'hi-IN', 'mr-IN'), 'hi-IN', 'pa-IN'), 'hi-IN', 'mr-IN')
    expect(usualFix(fixes, 'hi-IN')).toEqual({ code: 'mr-IN', times: 2 })
    expect(usualFix(fixes, 'ta-IN')).toBeNull()
  })
})

describe('the forty listed languages', () => {
  it('lists each once, with its own name', () => {
    expect(MOST_SPOKEN.length).toBe(40)
    expect(new Set(MOST_SPOKEN).size).toBe(40)
    for (const l of MOST_SPOKEN) expect(LANGUAGES[l] && NATIVE_NAMES[l], l).toBeTruthy()
  })
  it('gives every built-in pack a line for every phrase', () => {
    expect(PACK_LANGS.length).toBeGreaterThanOrEqual(25)
    for (const lang of PACK_LANGS) for (const p of PHRASES) expect(PACKS[lang]![p.id]?.native && PACKS[lang]![p.id]?.roman, `${lang} ${p.id}`).toBeTruthy()
  })
})
