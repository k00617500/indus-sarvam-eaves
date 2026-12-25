import data from '../content/world.json'

export interface WorldLanguage { name: string; iso: string; area: string; countries: string[] }
/** Every language in Glottolog that has an ISO 639-3 code, living or recorded. */
export const WORLD: WorldLanguage[] = (data as string[][]).map(([name, iso, area, countries]) => ({ name: name!, iso: iso!, area: area!, countries: countries ? countries.split(' ') : [] }))
export const AREAS = ['Africa', 'Eurasia', 'Papunesia', 'Australia', 'North America', 'South America']

/** ISO 639-3 codes of the languages Sarvam can hear. */
export const HEARD: Record<string, string> = {
  hin: 'hi-IN', ben: 'bn-IN', tam: 'ta-IN', tel: 'te-IN', mar: 'mr-IN', guj: 'gu-IN', kan: 'kn-IN', mal: 'ml-IN', pan: 'pa-IN', ory: 'od-IN', eng: 'en-IN',
  asm: 'as-IN', urd: 'ur-IN', npi: 'ne-IN', gom: 'kok-IN', kas: 'ks-IN', snd: 'sd-IN', san: 'sa-IN', sat: 'sat-IN', mni: 'mni-IN', brx: 'brx-IN', mai: 'mai-IN', dgo: 'doi-IN',
}

const names = new Map<string, string>()
let display: Intl.DisplayNames | null | undefined
export function countryName(code: string): string {
  let name = names.get(code)
  if (name === undefined) {
    if (display === undefined) try { display = new Intl.DisplayNames(['en'], { type: 'region' }) } catch { display = null }
    try { name = display?.of(code) ?? code } catch { name = code }
    names.set(code, name)
  }
  return name
}

/** Name, ISO code or country, starting matches first. */
export function searchWorld(query: string, area = '', limit = 40): { total: number; rows: WorldLanguage[] } {
  const q = query.trim().toLowerCase()
  const hits = WORLD.filter(l => (!area || l.area.includes(area)) && (!q || l.name.toLowerCase().includes(q) || l.iso === q || l.countries.some(c => countryName(c).toLowerCase() === q)))
  const rank = (l: WorldLanguage) => (l.name.toLowerCase() === q ? 0 : l.name.toLowerCase().startsWith(q) ? 1 : 2)
  if (q) hits.sort((a, b) => rank(a) - rank(b))
  return { total: hits.length, rows: hits.slice(0, limit) }
}

export const isHeard = (code: string) => Object.values(HEARD).includes(code)
