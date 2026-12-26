/**
 * Which language are these words in? Runs on the device: the writing system first, then a small trained
 * model inside each writing system that several languages share. Trained by training/train_identify.py.
 */
export interface Guess { code: string; share: number }
interface Model { langs: string[]; vocab: string; scale: number; weights: string[]; index?: Map<string, number> }

const SCRIPTS: [RegExp, string | string[]][] = [
  [/[\u3040-\u30ff]/gu, 'ja'], [/[\uac00-\ud7af]/gu, 'ko'], [/\p{Script=Han}/gu, 'zh'], [/\p{Script=Greek}/gu, 'el'], [/\p{Script=Hebrew}/gu, 'he'],
  [/\p{Script=Thai}/gu, 'th'], [/\p{Script=Ethiopic}/gu, 'am'], [/\p{Script=Gurmukhi}/gu, 'pa-IN'], [/\p{Script=Gujarati}/gu, 'gu-IN'], [/\p{Script=Oriya}/gu, 'od-IN'],
  [/\p{Script=Tamil}/gu, 'ta-IN'], [/\p{Script=Telugu}/gu, 'te-IN'], [/\p{Script=Kannada}/gu, 'kn-IN'], [/\p{Script=Malayalam}/gu, 'ml-IN'],
  [/\p{Script=Khmer}/gu, 'km'], [/\p{Script=Lao}/gu, 'lo'], [/\p{Script=Myanmar}/gu, 'my'], [/\p{Script=Sinhala}/gu, 'si'], [/\p{Script=Georgian}/gu, 'ka'], [/\p{Script=Armenian}/gu, 'hy'],
  [/\p{Script=Latin}/gu, ['Latin']], [/\p{Script=Cyrillic}/gu, ['Cyrillic']], [/\p{Script=Arabic}/gu, ['Arabic']], [/\p{Script=Devanagari}/gu, ['Devanagari']], [/\p{Script=Bengali}/gu, ['Bengali']],
]
let models: Promise<Record<string, Model>> | undefined
const load = () => (models ??= import('../content/identify.json').then(m => ((m as { default?: unknown }).default ?? m) as Record<string, Model>))

/** The server hands the model over itself, because Node loads JSON differently from the app's bundler. */
export const useModels = (from: Promise<unknown>) => { models = from as Promise<Record<string, Model>>; models.catch(() => {}) }

/** Must stay identical to clean() in training/train_identify.py. */
const clean = (text: string) => ' ' + text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\s]/gu, ' ').split(/\s+/u).filter(Boolean).join(' ') + ' '
function grams(text: string) {
  const t = [...clean(text)], out = clean(text).split(' ').filter(Boolean).map(w => '=' + w)
  for (let n = 1; n <= 4; n++) for (let i = 0; i + n <= t.length; i++) { const g = t.slice(i, i + n).join(''); if (g !== ' ') out.push(g) }
  return out
}

function score(model: Model, text: string): Guess[] {
  model.index ??= new Map(model.vocab.split('\t').map((g, i) => [g, i]))
  const total = model.langs.map(() => 0)
  let known = 0
  for (const g of grams(text)) {
    const at = model.index.get(g)
    if (at === undefined) continue
    known++
    model.weights.forEach((row, l) => { total[l]! += (row.charCodeAt(at) - 160) * model.scale })
  }
  // Nigerian Pidgin shares most words with English, so it needs one of its own words.
  const pidgin = model.langs.indexOf('pcm')
  if (pidgin >= 0 && !/\b(dey|abeg|wetin|sabi|una|wahala|wey|don|dem)\b/i.test(text)) total[pidgin]! -= 60
  // Every letter is counted in about five overlapping pieces, so the evidence is divided to keep the shares honest.
  const top = Math.max(...total), power = total.map(v => Math.exp((v - top) / 5)), sum = power.reduce((a, b) => a + b, 0)
  return known ? model.langs.map((code, i) => ({ code, share: power[i]! / sum })).sort((a, b) => b.share - a.share) : []
}

/** Likely languages, best first. Empty when there are no letters. */
export async function identify(text: string): Promise<Guess[]> {
  const found = SCRIPTS.map(([range, is]) => ({ is, n: text.match(range)?.length ?? 0 })).filter(s => s.n)
  if (!found.length) return []
  // Japanese mixes in Chinese characters, so any kana decides it.
  if (found.some(s => s.is === 'ja') && !found.some(s => s.is === 'ko')) return [{ code: 'ja', share: 1 }]
  const best = found.sort((a, b) => b.n - a.n)[0]!
  if (typeof best.is === 'string') return [{ code: best.is, share: 1 }]
  const model = (await load())[best.is[0]!]
  return model ? score(model, text).filter(g => g.share >= .005).slice(0, 5) : []
}

export interface Piece { text: string; code: string }
/** Splits speech that moves between languages. A piece needs four words and clear evidence to count as a switch. */
export async function pieces(text: string): Promise<Piece[]> {
  const whole = (await identify(text))[0]
  if (!whole) return []
  const out: Piece[] = []
  for (const line of text.split(/(?<=[.!?।？！。,;])\s+/u)) {
    const words = line.split(/\s+/)
    const guess = words.length >= 4 || /[^\u0000-\u024f]/u.test(line) ? (await identify(line))[0] : undefined
    const code = guess && guess.share > .9 ? guess.code : out.at(-1)?.code ?? whole.code
    const last = out.at(-1)
    if (last?.code === code) last.text += ' ' + line; else out.push({ text: line, code })
  }
  return out
}

/** One shape for every service's code: "fil-PH" and "tgl" are both "tl", "hi" is "hi-IN". */
export function sameCode(raw: string): string {
  const code = raw.trim(), short = code.toLowerCase().split(/[-_]/)[0]!
  const alias: Record<string, string> = { fil: 'tl', tgl: 'tl', cmn: 'zh', yue: 'yue', iw: 'he', in: 'id', or: 'od-IN', od: 'od-IN', msa: 'ms', arb: 'ar', swh: 'sw', eng: 'en', nb: 'no', nob: 'no', spa: 'es', fra: 'fr', deu: 'de', por: 'pt', ita: 'it', jpn: 'ja', kor: 'ko' }
  const indian = ['hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'as', 'ur', 'ne', 'kok', 'ks', 'sd', 'sa', 'sat', 'mni', 'brx', 'mai', 'doi']
  return alias[short] ?? (indian.includes(short) ? short + '-IN' : short)
}

/** What each listener reported about one clip. */
export interface Reports {
  /** Sarvam Saaras. It knows Indian languages and English only, and writes anything else as if it were one of them. */
  sarvam?: { transcript: string; code: string; sure: number } | null
  /** Sarvam 105B, which works out other languages from what Saaras wrote. */
  second?: { transcript: string; languages: { code: string; confidence: number }[] } | null
  /** Sarvam Prism: a probability for each Indian language and English, judged from the words. Asked only in close cases. */
  prism?: Record<string, number> | null
  /** Sarvam's own language check on the words. */
  check?: string
}
const SAARAS = new Set(['hi-IN', 'bn-IN', 'ta-IN', 'te-IN', 'mr-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'pa-IN', 'od-IN', 'en', 'as-IN', 'ur-IN', 'ne-IN', 'kok-IN', 'ks-IN', 'sd-IN', 'sa-IN', 'sat-IN', 'mni-IN', 'brx-IN', 'mai-IN', 'doi-IN'])
export const heardBySarvam = (code: string) => SAARAS.has(code)

/** Languages that are normally written in letters of their own, so words in Latin letters speak against them. */
const OWN_SCRIPT = new Set(['hi-IN', 'bn-IN', 'ta-IN', 'te-IN', 'mr-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'pa-IN', 'od-IN', 'as-IN', 'ur-IN', 'ne-IN', 'ja', 'ko', 'zh', 'ru', 'uk', 'el', 'he', 'ar', 'arz', 'fa', 'pnb', 'yue', 'wuu', 'bho', 'raj', 'mai-IN', 'ks-IN', 'th', 'am', 'km', 'lo', 'my', 'si', 'ka', 'hy'])
/** False when words are written in Latin letters although the language has its own. */
export const fits = (code: string, words: string) => !OWN_SCRIPT.has(code) || /[^\p{Script=Latin}\P{L}]/u.test(words)

/** Philippine languages the device tells well from Indian ones in Latin letters. Romanised Tamil can look like Ilocano, so that is left out. */
const CLEAR = new Set(['tl', 'ceb', 'hil'])
const PHILIPPINE = new Set(['tl', 'ceb', 'ilo', 'hil', 'war', 'pam', 'bcl', 'pag'])

/** Weighs every opinion. The shares add up to 1, and two that disagree leave a low share for the winner. */
export async function decideLanguage({ sarvam, second, prism, check }: Reports): Promise<Guess[]> {
  const votes = new Map<string, number>()
  const vote = (code: string, weight: number) => { if (code && weight > 0) votes.set(code, (votes.get(code) ?? 0) + weight) }
  const words = second?.transcript || sarvam?.transcript || ''
  const read = await identify(words), first = read[0]
  const filipino = !!first && first.share >= .5 && CLEAR.has(first.code)
  const count = words.trim().split(/\s+/).length
  const named = [sarvam?.code ?? '', ...(second?.languages ?? []).map(l => l.code)].filter(Boolean).map(sameCode)
  // A word or two says little; a sentence says a lot.
  for (const g of read) vote(g.code, g.share * (filipino && g === first && named.some(c => !fits(c, words)) ? 1 : Math.min(1, count / 6)))
  // Philippine languages share many words. The device has counted real sentences of each, so there a very clear Tagalog or Cebuano reading weighs more.
  const close = (code: string) => !!first && first.share > .9 && first.code !== 'hil' && CLEAR.has(first.code) && code !== first.code && PHILIPPINE.has(code)
  for (const l of second?.languages.slice(0, 5) ?? []) vote(sameCode(l.code), (close(sameCode(l.code)) ? .5 : 1.4) * Math.max(0, Math.min(1, l.confidence)))
  if (sarvam?.code) {
    const code = sameCode(sarvam.code)
    // Its "English" is trusted only if the words it wrote read as English too.
    const own = first && !second ? read.find(g => g.code === code)?.share ?? 0 : 1
    const other = second?.languages[0] && !SAARAS.has(sameCode(second.languages[0].code))
    // Hindi in Latin letters looks foreign to this device, so Sarvam's own check of the words can back Saaras up.
    const backed = !second && code !== 'en' && !!check && sameCode(check) === code && !filipino
    if (backed) vote(code, .5)
    vote(code, sarvam.sure * (backed ? 1 : other ? .15 : own < .2 && /[a-z]/i.test(words) ? .15 : 1))
  }
  // Hindi in Latin letters is still Hindi when a confident second opinion says so, unless the words are plainly Tagalog or Cebuano.
  const agreedBy = new Set(filipino ? [] : [...(second?.languages ?? []).filter(l => l.confidence >= .6 || (!PHILIPPINE.has(first?.code ?? '') && sameCode(l.code) === sameCode(sarvam?.code ?? ''))).map(l => sameCode(l.code)), ...(check ? [sameCode(check)] : [])])
  // Words the device reads clearly as Tagalog, say, cannot be Odia only because one listener has no name for Tagalog.
  if (filipino) { for (const [code, v] of votes) if (!fits(code, words)) votes.set(code, v * .1) }
  else if (first && first.share > .7 && count > 2 && !SAARAS.has(first.code)) for (const [code, v] of votes) if (!fits(code, words) && !agreedBy.has(code)) votes.set(code, v * .25)
  // These two know Indian languages and English only, so they speak up only when the answer is already one of those.
  const best = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
  if (SAARAS.has(best)) {
    for (const [code, p] of Object.entries(prism ?? {})) vote(sameCode(code), .8 * Math.max(0, Math.min(1, p)))
    if (check) vote(sameCode(check), .5)
  }
  const sum = [...votes.values()].reduce((a, b) => a + b, 0)
  return [...votes].map(([code, v]) => ({ code, share: v / sum })).sort((a, b) => b.share - a.share).slice(0, 5)
}
