import type { Lang } from '../core/places'
import { isLang } from '../core/places'

/**
 * The built-in audiobook scripts. Each language has the same 29 conversations of ten lines, so any two languages can be put together:
 * the woman's lines (0, 2, 4…) come from the learner's language and the man's (1, 3, 5…) from the one being learned.
 * Made by scripts/episode-lines.mjs. Written by AI, and no native speaker has checked them.
 */
export type Lines = (string[] | null)[]
type File = { default?: Lines }
const files: Record<Lang, () => Promise<unknown>> = {
  'hi-IN': () => import('./episodeLines/hi-IN'),
  'bn-IN': () => import('./episodeLines/bn-IN'),
  'ta-IN': () => import('./episodeLines/ta-IN'),
  'te-IN': () => import('./episodeLines/te-IN'),
  'mr-IN': () => import('./episodeLines/mr-IN'),
  'gu-IN': () => import('./episodeLines/gu-IN'),
  'kn-IN': () => import('./episodeLines/kn-IN'),
  'ml-IN': () => import('./episodeLines/ml-IN'),
  'pa-IN': () => import('./episodeLines/pa-IN'),
  'od-IN': () => import('./episodeLines/od-IN'),
  ceb: () => import('./episodeLines/ceb'),
  hil: () => import('./episodeLines/hil'),
  ilo: () => import('./episodeLines/ilo'),
  it: () => import('./episodeLines/it'),
  nl: () => import('./episodeLines/nl'),
  sv: () => import('./episodeLines/sv'),
  pl: () => import('./episodeLines/pl'),
  uk: () => import('./episodeLines/uk'),
  el: () => import('./episodeLines/el'),
  ms: () => import('./episodeLines/ms'),
  he: () => import('./episodeLines/he'),
  fi: () => import('./episodeLines/fi'),
  en: () => import('./episodeLines/en'),
  zh: () => import('./episodeLines/zh'),
  es: () => import('./episodeLines/es'),
  ar: () => import('./episodeLines/ar'),
  fr: () => import('./episodeLines/fr'),
  pt: () => import('./episodeLines/pt'),
  id: () => import('./episodeLines/id'),
  'ur-IN': () => import('./episodeLines/ur-IN'),
  ru: () => import('./episodeLines/ru'),
  de: () => import('./episodeLines/de'),
  ja: () => import('./episodeLines/ja'),
  pcm: () => import('./episodeLines/pcm'),
  arz: () => import('./episodeLines/arz'),
  vi: () => import('./episodeLines/vi'),
  sw: () => import('./episodeLines/sw'),
  ha: () => import('./episodeLines/ha'),
  tr: () => import('./episodeLines/tr'),
  pnb: () => import('./episodeLines/pnb'),
  tl: () => import('./episodeLines/tl'),
  yue: () => import('./episodeLines/yue'),
  wuu: () => import('./episodeLines/wuu'),
  fa: () => import('./episodeLines/fa'),
  ko: () => import('./episodeLines/ko'),
  am: () => import('./episodeLines/am'),
  th: () => import('./episodeLines/th'),
  'as-IN': () => import('./episodeLines/as-IN'),
  'mai-IN': () => import('./episodeLines/mai-IN'),
  bho: () => import('./episodeLines/bho'),
  raj: () => import('./episodeLines/raj'),
  'ks-IN': () => import('./episodeLines/ks-IN'),
  'kok-IN': () => import('./episodeLines/kok-IN'),
}
const read = new Map<string, Promise<Lines>>()
export function linesOf(code: string): Promise<Lines> {
  if (!isLang(code)) return Promise.resolve([])
  let job = read.get(code)
  if (!job) {
    job = files[code]().then(m => (m as File).default ?? m as Lines)
    read.set(code, job); job.catch(() => read.delete(code))
  }
  return job
}
export interface Script { turns: string[]; languages: string[]; /** What each line means in the listener's language. */ meanings?: string[] }
/** A ready conversation, or nothing when one of the two languages has no built-in script. */
export async function builtIn(home: string, target: string, index: number): Promise<Script | undefined> {
  const [mine, theirs] = (await Promise.all([linesOf(home), linesOf(target)])).map(l => l[index])
  if (!mine || !theirs) return
  return { turns: mine.map((line, i) => (i % 2 ? theirs[i]! : line)), languages: mine.map((_, i) => (i % 2 ? target : home)), meanings: mine }
}
