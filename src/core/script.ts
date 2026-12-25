import type { Lang } from './places'

/** Which writing system is this? Unicode ranges only, so it works offline on any device. */
const SCRIPTS: [name: string, range: RegExp, langs: Lang[]][] = [
  ['Devanagari', /[\u0900-\u097F]/g, ['hi-IN', 'mr-IN']],
  ['Bengali', /[\u0980-\u09FF]/g, ['bn-IN']],
  ['Gurmukhi', /[\u0A00-\u0A7F]/g, ['pa-IN']],
  ['Gujarati', /[\u0A80-\u0AFF]/g, ['gu-IN']],
  ['Odia', /[\u0B00-\u0B7F]/g, ['od-IN']],
  ['Tamil', /[\u0B80-\u0BFF]/g, ['ta-IN']],
  ['Telugu', /[\u0C00-\u0C7F]/g, ['te-IN']],
  ['Kannada', /[\u0C80-\u0CFF]/g, ['kn-IN']],
  ['Malayalam', /[\u0D00-\u0D7F]/g, ['ml-IN']],
  ['Latin', /[A-Za-z]/g, []],
]
export function detectScript(text: string): { script: string; langs: Lang[]; share: number } | null {
  const counts = SCRIPTS.map(([script, range, langs]) => ({ script, langs, n: text.match(range)?.length ?? 0 }))
  const total = counts.reduce((a, c) => a + c.n, 0)
  const best = counts.sort((a, b) => b.n - a.n)[0]!
  return total ? { script: best.script, langs: best.langs, share: best.n / total } : null
}
