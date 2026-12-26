import { expect, it } from 'vitest'
import { decideLanguage, identify, pieces, sameCode } from '../src/core/identify'
import { findLanguages, REGISTRY } from '../src/core/registry'

it('tells Philippine languages from English and from each other', async () => {
  const said: [string, string][] = [
    ['tl', 'Kumusta, ako si Ana, galing ako sa Visayas, ako ay 21 years old na sa ngayon'], ['tl', 'Magandang umaga po, saan po ang palengke?'],
    ['ceb', 'Maayong buntag, asa man ang merkado?'], ['ilo', 'Naimbag a bigat, ayan ti tiendaan?'], ['hil', 'Maayong aga, diin ang merkado palihog?'],
    ['en', 'Good morning, where can I find the market?'], ['es', 'Buenos días, ¿dónde está el mercado?'], ['id', 'Selamat pagi, di mana pasarnya?'],
    ['ja', '市場はどこですか'], ['ko', '시장이 어디예요'], ['ru', 'Где находится рынок, скажите пожалуйста'], ['hi-IN', 'बाज़ार कहाँ है, मुझे बताइए'],
  ]
  for (const [code, text] of said) expect([text, (await identify(text))[0]?.code]).toEqual([text, code])
  expect(await identify('12 34')).toEqual([])
})
it('does not believe a service that calls Filipino words English', async () => {
  const sarvam = { transcript: 'Kumusta, ako ay galing sa Visayas, 21 years old na ako', code: 'en-IN', sure: 1 }
  expect((await decideLanguage({ sarvam }))[0]!.code).toBe('tl')
  const both = await decideLanguage({ sarvam, second: { transcript: sarvam.transcript, languages: [{ code: 'fil', confidence: .95 }, { code: 'ceb', confidence: .05 }] } })
  expect(both[0]!.code).toBe('tl'); expect(both[0]!.share).toBeGreaterThan(.8)
  const hindi = await decideLanguage({ sarvam: { transcript: 'मैं बाज़ार जा रहा हूँ, आप कैसे हैं', code: 'hi-IN', sure: .97 } })
  expect(hindi[0]).toMatchObject({ code: 'hi-IN' })
  expect((await decideLanguage({ sarvam: { transcript: 'I am going to the market, how are you', code: 'en-IN', sure: .9 } }))[0]!.code).toBe('en')
})
it('leaves a low share when the opinions disagree', async () => {
  const mixed = await decideLanguage({ second: { transcript: 'ok', languages: [{ code: 'tl', confidence: .5 }, { code: 'en', confidence: .5 }] } })
  expect(mixed[0]!.share).toBeLessThan(.7)
})
it('finds where the speech changes language', async () => {
  const parts = await pieces('Magandang umaga po sa inyong lahat. Today we are going to talk about the weather. Маршрут автобуса изменился сегодня.')
  expect(parts.map(p => p.code)).toEqual(['tl', 'en', 'ru'])
})
it('keeps one code per language and a complete registry', () => {
  expect(['fil-PH', 'tgl', 'hi', 'or-IN', 'en-IN', 'zh-CN'].map(sameCode)).toEqual(['tl', 'tl', 'hi-IN', 'od-IN', 'en', 'zh'])
  expect(new Set(REGISTRY.map(e => e.code)).size).toBe(REGISTRY.length)
  expect(REGISTRY.every(e => e.name && /^[a-z]{3}$/.test(e.iso3))).toBe(true)
  expect(findLanguages('ilonggo').map(e => e.code)).toEqual(['hil'])
})
it('keeps Ilocano when a listener without a name for it guesses Odia', async () => {
  const said = ['Naimbag a bigat, ayan ti tiendaan?', 'Agyamanak unay iti tulong mo kaniak', 'Kayat ko ti mangan ita a rabii', 'Mano ti bayad na daytoy, manang?']
  const right = await Promise.all(said.map(async w => (await decideLanguage({ sarvam: { code: 'od-IN', sure: .9, transcript: w }, second: { transcript: w, languages: [{ code: 'od-IN', confidence: .4 }, { code: 'ilo', confidence: .35 }] } } as never))[0]!.code))
  expect(right).toEqual(said.map(() => 'ilo'))
})
