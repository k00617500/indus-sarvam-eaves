import spoken from '../content/spoken.json'
import { countryAt, middleOf, type Point } from './map'
import { nameOf } from './languages'
import { SPOTS, type Lang } from './places'
import { countryName, WORLD } from './world'
import type { SeenPlace } from '../providers/sarvam'

/** The atlas shortens some names that the language list spells out. */
export const FULL: Record<string, string> = { 'United States of America': 'United States', Turkey: 'Türkiye', 'Dem. Rep. Congo': 'Congo - Kinshasa', Congo: 'Congo - Brazzaville', Myanmar: 'Myanmar (Burma)', 'Bosnia and Herz.': 'Bosnia & Herzegovina', Macedonia: 'North Macedonia', 'S. Sudan': 'South Sudan', 'Dominican Rep.': 'Dominican Republic', 'Central African Rep.': 'Central African Republic', eSwatini: 'Eswatini' }
const CODES = Object.keys(spoken)
export const codeOf = (country: string) => CODES.find(c => countryName(c) === (FULL[country] ?? country)) ?? ''

/** Countries where the Unicode figures hide what is heard in the street, because they count second languages. */
const STREET: Record<string, string[]> = { PH: ['tl', 'en', 'ceb'], EG: ['arz', 'ar', 'en'], PK: ['ur-IN', 'pnb', 'sd-IN'], IN: ['hi-IN', 'en', 'bn-IN'], NG: ['en', 'pcm', 'ha'], KE: ['sw', 'en', 'ki'], US: ['en', 'es', 'zh'], CH: ['de', 'fr', 'it'], BE: ['nl', 'fr', 'de'], AE: ['ar', 'en', 'hi-IN'], SG: ['en', 'zh', 'ms'] }
/** The three most spoken in each Indian state, by the 2011 census. */
const STATES: [RegExp, string[]][] = [
  [/rajasthan|pushkar|jaipur|jodhpur|udaipur|ajmer|bikaner|jaisalmer/i, ['hi-IN', 'raj', 'pa-IN']], [/delhi/i, ['hi-IN', 'pa-IN', 'ur-IN']], [/uttar pradesh|varanasi|agra|lucknow|kanpur|prayagraj/i, ['hi-IN', 'ur-IN', 'bho']],
  [/bihar|patna|gaya/i, ['hi-IN', 'mai-IN', 'bho']], [/madhya pradesh|bhopal|indore/i, ['hi-IN', 'mr-IN', 'ur-IN']], [/maharashtra|mumbai|pune|nagpur|nashik/i, ['mr-IN', 'hi-IN', 'ur-IN']],
  [/karnataka|bengaluru|bangalore|mysuru|mysore/i, ['kn-IN', 'ur-IN', 'te-IN']], [/tamil nadu|chennai|madurai|coimbatore/i, ['ta-IN', 'te-IN', 'kn-IN']], [/telangana|hyderabad/i, ['te-IN', 'ur-IN', 'hi-IN']],
  [/andhra|vijayawada|visakhapatnam/i, ['te-IN', 'ur-IN', 'ta-IN']], [/west bengal|kolkata|darjeeling/i, ['bn-IN', 'hi-IN', 'sat-IN']], [/kerala|kochi|thiruvananthapuram/i, ['ml-IN', 'ta-IN', 'en']], [/gujarat|ahmedabad|surat/i, ['gu-IN', 'hi-IN', 'sd-IN']],
  [/punjab|amritsar|ludhiana/i, ['pa-IN', 'hi-IN', 'ur-IN']], [/odisha|orissa|bhubaneswar|puri/i, ['od-IN', 'hi-IN', 'te-IN']], [/goa|panaji/i, ['kok-IN', 'mr-IN', 'hi-IN']], [/assam|guwahati/i, ['as-IN', 'bn-IN', 'hi-IN']], [/kashmir|srinagar|jammu/i, ['ks-IN', 'hi-IN', 'doi-IN']],
]
export const languageName = (code: string) => { const known = nameOf(code); if (known) return known; try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code } catch { return code } }
/** Up to three languages people speak there, most spoken first. */
export function spokenAt(country: string, where = ''): string[] {
  const state = country === 'IN' ? STATES.find(([r]) => r.test(where))?.[1] : undefined
  return state ?? STREET[country] ?? ((spoken as unknown as Record<string, [string, number][]>)[country] ?? []).filter(([code, share], i) => (!i || share >= 2) && languageName(code) !== code).map(([code]) => code)
}

/** The country where each language is most at home, for when nothing else tells where someone is. */
const HOME: Record<string, string> = { tl: 'PH', ceb: 'PH', hil: 'PH', ilo: 'PH', war: 'PH', pam: 'PH', bcl: 'PH', pag: 'PH', es: 'ES', pt: 'PT', fr: 'FR', de: 'DE', it: 'IT', nl: 'NL', sv: 'SE', pl: 'PL', uk: 'UA', el: 'GR', ms: 'MY', he: 'IL', fi: 'FI', zh: 'CN', ar: 'SA', arz: 'EG', id: 'ID', jv: 'ID', su: 'ID', ru: 'RU', ja: 'JP', pcm: 'NG', vi: 'VN', sw: 'TZ', ha: 'NG', tr: 'TR', pnb: 'PK', yue: 'HK', wuu: 'CN', fa: 'IR', ko: 'KR', am: 'ET', th: 'TH', 'ur-IN': 'PK', 'ne-IN': 'NP', bho: 'IN', raj: 'IN', my: 'MM', km: 'KH', lo: 'LA', si: 'LK', bg: 'BG', cs: 'CZ', da: 'DK', no: 'NO', hu: 'HU', ro: 'RO', sr: 'RS', hr: 'HR', ka: 'GE', hy: 'AM' }
const homeOf = (code: string) => HOME[code] ?? (code.endsWith('-IN') && code !== 'en-IN' ? 'IN' : WORLD.find(l => l.iso === code)?.countries[0] ?? '')

/** "You are in the Philippines", not "in Philippines". */
export const withThe = (place: string) => (/^(Philippines|United |Netherlands|Maldives|Bahamas|Gambia|Seychelles|Solomon Islands|Marshall Islands|Comoros|Dominican Republic|Central African Republic)/.test(place) ? `the ${place}` : place)

export interface Whereabouts {
  /** "Pushkar, India", or only a country. */
  place: string; country: string; langs: string[]; /** The language that was seen or heard. */ heard?: string
  /** What the answer rests on. A language alone is the weakest. */
  by: 'photo' | 'gps' | 'language'; clue?: string; at?: Point; /** Where the device is, when that is another country than the language's. */ now?: string
}
const far = (a: Point, b: Point) => { const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)) }
export const kmBetween = far

/** A position turned into a country and, near a known city, a region. No map service is asked. */
export function fromFix(fix: Point, heard?: string): Whereabouts | null {
  const land = countryAt(fix)
  if (!land) return null
  const code = codeOf(land), near = code === 'IN' ? [...SPOTS].sort((a, b) => far(fix, a) - far(fix, b))[0] : undefined
  const region = near && far(fix, near) < 160 && !/ or /.test(near.place) ? near.place : ''
  return { place: region ? `${region}, India` : FULL[land] ?? land, country: code, langs: spokenAt(code, region), heard, by: 'gps', at: fix }
}
/** The best answer from what a photo showed, where the person is, and which language was found. */
export function whereabouts({ seen, fix, heard }: { seen?: SeenPlace | null; fix?: Point; heard?: string }): Whereabouts | null {
  if (seen && CODES.includes(seen.country)) {
    const name = countryName(seen.country), town = seen.city || seen.region
    const atlas = Object.entries(FULL).find(([, v]) => v === name)?.[0] ?? name
    return { place: town && town !== name ? `${town}, ${name}` : name, country: seen.country, langs: spokenAt(seen.country, `${seen.city} ${seen.region}`), heard, by: 'photo', clue: seen.clue, at: middleOf(atlas) }
  }
  const here = fix && fromFix(fix, heard)
  const country = heard && heard !== 'en' ? homeOf(heard) : ''
  // A Hindi recording played in Manila is about India. The position only wins when that language is spoken there.
  if (here && (!country || country === here.country || here.langs.includes(heard!))) return here
  if (!country) return null
  const name = countryName(country), atlas = Object.entries(FULL).find(([, v]) => v === name)?.[0] ?? name
  return { place: name, country, langs: [...new Set([heard!, ...spokenAt(country)])].slice(0, 3), heard, by: 'language', at: middleOf(atlas), now: here?.place }
}
/** Languages from that place eaves can teach, with the one that was found first. */
export const teachable = (w: Whereabouts, can: (code: string) => code is Lang) => [...new Set([...(w.heard ? [w.heard] : []), ...w.langs])].filter(can).filter(l => l !== 'en')
