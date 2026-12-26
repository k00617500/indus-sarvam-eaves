import { expect, it } from 'vitest'
import { ANIMALS, REGIONS } from '../src/core/animals'
import { safeStep, understand } from '../src/core/helper'
import { climbed, dice, isRight, LEVELS, makeLevel, pointsFor, START, totalXp } from '../src/core/ladder'
import { shapeOf } from '../src/core/shapes'
import { decideLanguage, fits } from '../src/core/identify'
import { requestFor } from '../worker/policy'
import { apply, EMPTY_FEED, view, type Feed } from '../worker/social'

it('makes every level answerable, with one right option', () => {
  for (const lang of ['hi-IN', 'tl', 'es', 'ja'] as const) for (let level = 1; level <= LEVELS; level++) for (const q of makeLevel(lang, level, dice(level))) {
    expect(isRight(q, q.answer)).toBe(true)
    if (q.kind === 'type') { expect(isRight(q, q.roman)).toBe(true); continue }
    if (q.kind === 'build') { for (const w of q.answer.split(' ')) expect(q.options).toContain(w); continue }
    expect(q.options.filter(o => o === q.answer)).toHaveLength(1); expect(new Set(q.options).size).toBe(q.options.length)
    for (const o of q.options) if (o !== q.answer) expect(isRight(q, o)).toBe(false)
  }
})
it('opens the next level only with hearts left, and does not reward repeating', () => {
  const lost = climbed(START, 1, 90, 0); expect([lost.level, lost.xp, lost.gained]).toEqual([1, 0, 0])
  const won = climbed(START, 1, 90, 2); expect([won.level, won.xp]).toEqual([2, 90])
  expect(climbed(won, 1, 90, 2).gained).toBe(0); expect(climbed(won, 1, 90, 3).gained).toBeGreaterThan(0)
  expect(pointsFor(31, 1, 6)).toBeGreaterThan(pointsFor(1, 1, 6)); expect(totalXp({ a: won, b: won })).toBe(180)
})
it('has seven animals for each region, all with a body', () => {
  for (const r of REGIONS) expect(ANIMALS.filter(a => a.region === r).length).toBeGreaterThanOrEqual(7)
  expect(new Set(ANIMALS.map(a => a.id)).size).toBe(50)
  for (const a of ANIMALS) { const n = shapeOf(a).limbs.length; expect(n).toBeGreaterThan(5); expect(n).toBeLessThanOrEqual(26) }
})
it('understands clear requests without the network and refuses strange steps', () => {
  expect(understand('How do you say “How much is this?” in Tamil')).toMatchObject({ action: 'translate', value: 'ta-IN|How much is this?' })
  expect(understand('open scan')).toMatchObject({ action: 'open', value: 'scan' }); expect(understand('Quiz me')).toMatchObject({ action: 'challenge' })
  expect(understand('Where is India Gate?')).toMatchObject({ action: 'find', value: 'india gate' }); expect(understand('Teach me Bisaya')).toMatchObject({ action: 'learn', value: 'ceb' })
  expect(understand('Tell me about the history of Kerala')).toBeUndefined()
  expect(safeStep({ action: 'open', value: 'https://evil.test' }).action).toBe('none'); expect(safeStep({ action: 'delete', value: 'all' }).action).toBe('none')
  expect(safeStep({ action: 'speak', value: 'hi|नमस्ते' })).toEqual({ action: 'speak', value: 'hi-IN|नमस्ते' })
  expect(requestFor('/assist', { input: 'x'.repeat(6001) })).toBeUndefined(); expect(requestFor('/identify', { input: 'kaise ho' })).toMatchObject({ path: '/text-lid' })
})
it('ranks the board by points and shows only known animals', () => {
  const score = (f: Feed, handle: string, xp: number, animal: string) => apply(f, { type: 'score', handle, solid: 1, answers: 1, streak: 1, xp, level: 1, animal }, handle.padEnd(40, 'x'), handle, 1e12) as Feed
  const v = view(score(score(EMPTY_FEED, 'ana', 50, 'fox'), 'ben', 90, '<img>'), '')
  expect(v.board.map(b => [b.by, b.xp, b.face])).toEqual([['ben', 90, ''], ['ana', 50, 'fox']])
})
it('does not call Tagalog words Odia because one listener does not know Tagalog', async () => {
  const out = await decideLanguage({ sarvam: { transcript: 'kumain na ako kanina pa kaya busog na ako', code: 'od-IN', sure: .95 }, second: null })
  expect(out[0]!.code).toBe('tl'); expect(fits('od-IN', 'ako')).toBe(false); expect(fits('od-IN', 'ନମସ୍କାର')).toBe(true)
})
it('keeps Indian languages typed or heard in Latin letters', async () => {
  for (const [words, code] of [['mera naam rahul hai aur main dilli mein rehta hoon', 'hi-IN'], ['en peyar kumar naan chennaiyil vasikkiren', 'ta-IN'], ['naa peru ravi nenu hyderabad lo untanu', 'te-IN']] as const)
    expect((await decideLanguage({ sarvam: { transcript: words, code, sure: .95 }, second: { transcript: words, languages: [{ code, confidence: .9 }] } }))[0]!.code).toBe(code)
  const tl = 'Kumain ka na ba kanina? Saan po ang sakayan?'
  expect((await decideLanguage({ sarvam: { transcript: 'କୁମାଇନ କା ନା', code: 'od-IN', sure: .95 }, second: { transcript: tl, languages: [{ code: 'tl', confidence: .9 }] } }))[0]!.code).toBe('tl')
})
it('does not let an echoed "Odia" beat words that are plainly Tagalog', async () => {
  const words = 'Kumain ka na ba kanina? Saan po ang sakayan ng jeep?'
  for (const confidence of [.05, .3, .9])
    expect((await decideLanguage({ sarvam: { transcript: words, code: 'od-IN', sure: .95 }, second: { transcript: words, languages: [{ code: 'od', confidence }] } }))[0]!.code).toBe('tl')
})
it('keeps Hindi in Latin letters when only the text check answers', async () => {
  const words = 'mera naam rahul hai aur main dilli mein rehta hoon'
  expect((await decideLanguage({ sarvam: { transcript: words, code: 'hi-IN', sure: .95 }, second: null, check: 'hi-IN' }))[0]!.code).toBe('hi-IN')
})
it('keeps clear Tagalog when the language model says Cebuano', async () => {
  const words = 'Magandang umaga po, saan po ang sakayan ng jeep papuntang palengke?'
  expect((await decideLanguage({ sarvam: { transcript: words, code: 'en-IN', sure: .99 }, second: { transcript: words, languages: [{ code: 'ceb', confidence: .99 }] } }))[0]!.code).toBe('tl')
})
it('keeps short Tagalog when both listeners say Odia, and correct Cebuano as Cebuano', async () => {
  for (const words of ['Saan ka pupunta?', 'Nasaan ang banyo?', 'Salamat po.', 'Kumain ka na ba kanina?', 'Magkano po ito?', 'Anong oras na?', 'Ano ang pangalan mo?'])
    for (const confidence of [.3, .9])
      expect([words, (await decideLanguage({ sarvam: { transcript: words, code: 'od-IN', sure: .95 }, second: { transcript: words, languages: [{ code: 'od', confidence }] } }))[0]!.code]).toEqual([words, 'tl'])
  for (const words of ['Nanay, gutom na ang mga bata.', 'Diri lang sa kanto, manong.', 'Asa ka paingon?'])
    expect([words, (await decideLanguage({ sarvam: { transcript: words, code: 'en-IN', sure: .9 }, second: { transcript: words, languages: [{ code: 'ceb', confidence: .95 }] } }))[0]!.code]).toEqual([words, 'ceb'])
})
it('keeps short Hindi and Tamil in Latin letters when both listeners agree', async () => {
  for (const [words, code] of [['mera naam rahul hai', 'hi-IN'], ['aap kaise hain', 'hi-IN'], ['tum kahan ho', 'hi-IN'], ['kya haal hai', 'hi-IN'], ['en peyar kumar', 'ta-IN'], ['mera naam rahul hai aur main dilli mein rehta hoon', 'hi-IN']] as const)
    for (const confidence of [.5, .9])
      expect([words, (await decideLanguage({ sarvam: { transcript: words, code, sure: .95 }, second: { transcript: words, languages: [{ code, confidence }] } }))[0]!.code]).toEqual([words, code])
})
