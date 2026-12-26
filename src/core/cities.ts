import raw from '../content/cities.json' with { type: 'json' }
import { PACKS } from '../content/phrases'
import { nameOf } from './languages'
import { isLang, PLACES } from './places'
import { countryName } from './world'

/** Large cities and capitals of every country, biggest first. `lang` is a language heard there every day. */
export interface City { city: string; country: string; lat: number; lon: number; lang: string; hello: string; /** People, in thousands. */ size: number }
const HELLO: Record<string, string> = {
  ceb: 'Kumusta', hil: 'Kamusta', ilo: 'Kablaaw', war: 'Maupay', bcl: 'Marhay na aldaw', it: 'Ciao', nl: 'Hallo', sv: 'Hej', pl: 'Cześć', uk: 'Привіт', el: 'Γεια σας', ms: 'Helo', he: 'שלום', fi: 'Hei', ha: 'Sannu', am: 'ሰላም', pcm: 'How you dey', arz: 'أهلاً',
  'gu-IN': 'નમસ્તે', 'ml-IN': 'നമസ്കാരം', 'pa-IN': 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'od-IN': 'ନମସ୍କାର', 'as-IN': 'নমস্কাৰ', 'ne-IN': 'नमस्ते', 'kok-IN': 'नमस्कार', wuu: '侬好', ro: 'Bună', sr: 'Здраво', sq: 'Përshëndetje', no: 'Hei', my: 'မင်္ဂလာပါ', so: 'Salaan', uz: 'Salom', hu: 'Szia', km: 'សួស្តី',
  cs: 'Ahoj', da: 'Hej', bg: 'Здравейте', az: 'Salam', hy: 'Բարեւ', ka: 'გამარჯობა', ky: 'Салам', mn: 'Сайн байна уу', hr: 'Bok', bs: 'Zdravo', tg: 'Салом', si: 'ආයුබෝවන්', lt: 'Labas', mk: 'Здраво', sk: 'Ahoj', et: 'Tere', lv: 'Sveiki', sl: 'Živjo', af: 'Hallo', lo: 'ສະບາຍດີ', is: 'Halló', ca: 'Hola', mg: 'Salama', mt: 'Bonġu', ht: 'Bonjou', kk: 'Сәлем', yo: 'Báwo', zu: 'Sawubona', kin: 'Muraho', ckb: 'سڵاو', ps: 'سلام', ig: 'Ndewo', cbk: 'Buenos dias', 'doi-IN': 'नमस्ते', sna: 'Mhoro', ary: 'السلام', aeb: 'عسلامة', apc: 'مرحبا', arq: 'السلام', apd: 'السلام',
}
export const helloIn = (code: string) => HELLO[code] ?? (isLang(code) ? Object.values(PACKS[code] ?? {})[0]?.native : undefined) ?? ''
export const CITIES: City[] = (raw as unknown as [string, string, number, number, string, number][]).map(([city, country, lat, lon, lang, size]) => ({ city, country: countryName(country), lat, lon, lang, hello: helloIn(lang), size }))
/** Starting guesses of what is heard in a chosen place. */
export function priorFor(place: string): Record<string, number> {
  if (Object.hasOwn(PLACES, place)) return PLACES[place] as Record<string, number>
  const at = CITIES.find(c => `${c.city}, ${c.country}` === place)
  return at ? { [at.lang]: .8, ...(at.lang === 'en' ? {} : { en: .1 }) } : {}
}
/** Name, country or language. Names that start with the words come first, then bigger cities. */
export function findCities(query: string, limit = 30): City[] {
  const flat = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), q = flat(query.trim())
  if (!q) return CITIES.slice(0, limit)
  const near = (c: City) => (flat(c.city).startsWith(q) ? 0 : flat(c.city).includes(q) ? 1 : 2)
  return CITIES.filter(c => flat(`${c.city}|${c.country}|${nameOf(c.lang) ?? ''}`).includes(q)).sort((a, b) => near(a) - near(b)).slice(0, limit)
}
