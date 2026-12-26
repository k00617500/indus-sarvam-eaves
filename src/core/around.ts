import { adopt } from './adopt'
import { CITIES } from './cities'
import { countryAt, type Point } from './map'
import { FULL } from './whereabouts'
import { countryName, WORLD } from './world'

export interface Around { city: string; country: string; /** Languages recorded in the country. */ recorded: number; /** Languages Eaves can teach that are heard there, the one heard at this spot first. */ langs: string[] }

/** What is spoken around a point, from the city list and Glottolog stored in the app. */
export function around(at: Point): Around | null {
  const squeeze = Math.cos(at.lat * Math.PI / 180), gap = (c: { lat: number; lon: number }) => Math.hypot(c.lat - at.lat, (((c.lon - at.lon + 540) % 360) - 180) * squeeze)
  const byGap = [...CITIES].sort((a, b) => gap(a) - gap(b)), found = countryAt(at)
  const near = byGap.find(c => !found || c.country === found || c.country === FULL[found]) ?? byGap[0]!
  // Far out at sea there is nobody to talk to.
  if (!found && gap(near) > 4) return null
  const country = near.country
  const langs = [near.lang, ...CITIES.filter(c => c.country === country).map(c => c.lang)].filter((l, i, all) => all.indexOf(l) === i && adopt(l))
  // Someone reading this already has English, so another local language comes first.
  if (langs[0] === 'en' && langs.length > 1) langs.push(langs.shift()!)
  return { city: near.city, country, recorded: WORLD.filter(l => l.countries.some(c => countryName(c) === country)).length, langs: langs.slice(0, 8) }
}
