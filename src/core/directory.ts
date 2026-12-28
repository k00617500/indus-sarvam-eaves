import { LANGUAGES, MOST_SPOKEN, NATIVE_NAMES, type Lang } from './places'

// Approximate speaker counts and ordering supplied for the featured collection.
export const directory: Record<Lang, [string, string?]> = {
  ceb:['Philippines'],hil:['Philippines'],ilo:['Philippines'],it:['Italy'],nl:['Netherlands, Belgium'],sv:['Sweden'],pl:['Poland'],uk:['Ukraine'],el:['Greece'],ms:['Malaysia'],he:['Israel'],fi:['Finland'],
  en: ['Worldwide', '1.49B'], zh: ['East Asia', '1.18B'], 'hi-IN': ['South Asia', '611M'],
  es: ['Europe, Latin America', '561M'], ar: ['Middle East, North Africa', '335M'],
  fr: ['Europe, Africa, Americas', '334M'], 'bn-IN': ['Bangladesh, India', '274M'],
  pt: ['Brazil, Portugal, Africa', '269M'], id: ['Southeast Asia', '255M'], 'ur-IN': ['Pakistan, India', '246M'],
  ru: ['Eastern Europe, Central Asia', '210M'], de: ['Central Europe', '133M'], ja: ['East Asia', '126M'],
  pcm: ['West Africa', '121M'], arz: ['North Africa', '118M'], 'mr-IN': ['India', '99M'],
  vi: ['Southeast Asia', '97M'], 'te-IN': ['India', '96M'], sw: ['East Africa', '95M'], ha: ['West Africa', '95M'],
  tr: ['Turkey, Central Asia', '94M'], pnb: ['Pakistan', '90M'], tl: ['Philippines', '87M'], 'ta-IN': ['India, Sri Lanka', '86M'],
  yue: ['China, Hong Kong', '86M'], wuu: ['Eastern China', '83M'], fa: ['Iran', '83M'], ko: ['North Korea, South Korea', '82M'],
  am: ['Ethiopia', '78M'], th: ['Thailand', '71M'], 'kn-IN': ['Karnataka'], 'ml-IN': ['Kerala, Lakshadweep'],
  'gu-IN': ['Gujarat'], 'od-IN': ['Odisha'], 'as-IN': ['Assam'], 'mai-IN': ['Bihar, Jharkhand'], bho: ['Bihar, Uttar Pradesh'],
  raj: ['Rajasthan'], 'ks-IN': ['Jammu and Kashmir'], 'kok-IN': ['Goa, Karnataka, Maharashtra'], 'pa-IN': ['Punjab'],
}
const alias: Partial<Record<Lang, string>> = { tl: 'Filipino', 'od-IN': 'Oriya', yue: 'Yue Chinese', fa: 'Iranian Persian' }
export function featured(query: string) {
  const q = query.trim().toLowerCase()
  return [...new Set([...MOST_SPOKEN,'pa-IN' as const,...Object.keys(LANGUAGES) as Lang[]])].filter(l =>
    [LANGUAGES[l], NATIVE_NAMES[l], directory[l]?.[0], alias[l], l].some(t => t?.toLowerCase().includes(q)))
}
