// Makes src/content/cities.json from the "all-the-cities" package (GeoNames, CC BY 4.0).
// Use: node scripts/build-cities.mjs path/to/cities.pbf
import fs from 'node:fs'
import { PbfReader } from 'pbf'
import { spokenAt } from '../src/core/whereabouts.ts'
import { nameOf } from '../src/core/languages.ts'
import { countryName } from '../src/core/world.ts'

const pbf = new PbfReader(fs.readFileSync(process.argv[2]))
let lat = 0, lon = 0
const all = []
const read = (tag, c, p) => {
  if (tag === 2) c.name = p.readString(); else if (tag === 3) c.country = p.readString(); else if (tag === 7) c.kind = p.readString(); else if (tag === 8) c.area = p.readString()
  else if (tag === 9) c.people = p.readVarint(); else if (tag === 10) { lon += p.readSVarint(); c.lon = lon / 1e5 } else if (tag === 11) { lat += p.readSVarint(); c.lat = lat / 1e5 }
}
while (pbf.pos < pbf.length) all.push(pbf.readMessage(read, { people: 0 }))

/** The language heard most in a region, where that differs from the whole country. */
const REGION = {
  IN: { '07': 'hi-IN', 16: 'mr-IN', 19: 'kn-IN', 25: 'ta-IN', 40: 'te-IN', '02': 'te-IN', 28: 'bn-IN', 13: 'ml-IN', '09': 'gu-IN', 23: 'pa-IN', 21: 'od-IN', 33: 'kok-IN', '03': 'as-IN', 12: 'ks-IN', 22: 'ta-IN', 26: 'bn-IN', 17: 'mni-IN', 29: 'ne-IN' },
  PH: { '07': 'ceb', 10: 'ceb', 11: 'ceb', 13: 'ceb', '09': 'ceb', '06': 'hil', 12: 'hil', '01': 'ilo', '02': 'ilo', 15: 'ilo', '08': 'war', '05': 'bcl' }, CA: { 10: 'fr' },
}
/** Cities whose street language differs from the rest of their region. '*' is the whole place. */
const CITY = {
  HK: {'*': 'yue'},
  MO: {'*': 'yue'},
  CN: {'Guangzhou': 'yue', 'Foshan': 'yue', 'Dongguan': 'yue', 'Jiangmen': 'yue', 'Zhongshan': 'yue'},
  BE: {'Brussels': 'fr', 'Charleroi': 'fr', 'Liège': 'fr', 'Namur': 'fr'},
  CH: {'Genève': 'fr', 'Geneva': 'fr', 'Lausanne': 'fr'},
  IQ: {'Erbil': 'ckb', 'Sulaymānīyah': 'ckb', 'As Sulaymānīyah': 'ckb', 'Dihok': 'kmr'},
  IN: {'Jammu': 'doi-IN'},
  PH: {'Zamboanga': 'cbk'},
  NG: {'Kano': 'ha', 'Kaduna': 'ha', 'Zaria': 'ha', 'Sokoto': 'ha', 'Katsina': 'ha', 'Maiduguri': 'ha', 'Ibadan': 'yo', 'Lagos': 'yo', 'Abeokuta': 'yo', 'Ilorin': 'yo', 'Enugu': 'ig', 'Aba': 'ig', 'Onitsha': 'ig', 'Owerri': 'ig'},
  PK: {'Peshawar': 'ps', 'Quetta': 'ps', 'Mardan': 'ps', 'Mingora': 'ps'},
}
const SAME = { 'Hāora': 'Howrah', 'Sūrat': 'Surat', Legaspi: 'Legazpi', Cochin: 'Kochi', 'Ludhiāna': 'Ludhiana', }
/** Three-letter codes for the few languages the app has no two-letter name for. */
const LONG = { ak: 'twi', wo: 'wol', gn: 'gug', sn: 'sna', bm: 'bam', rw: 'kin', tk: 'tuk', ti: 'tir', rn: 'run', st: 'sot', sg: 'sag', to: 'ton', sm: 'smo', dv: 'div', dz: 'dzo', bi: 'bis', kl: 'kal', fo: 'fao', fj: 'fij' }
/** Villages that the source lists with a whole district's people. */
const WRONG = ['Budta', 'Najafgarh', 'Nowrangapur', 'Malingao', 'Mantampay', 'Pimpri', 'Mansilingan']
const per = {}
const list = all.filter(c => !['PPLX', 'PPLQ', 'PPLH', 'PPLCH', 'PPLW'].includes(c.kind) && !WRONG.includes(c.name)).sort((a, b) => b.people - a.people).filter((c, i) => {
  const n = per[c.country] = (per[c.country] ?? 0) + 1
  return i < 850 || c.kind === 'PPLC' || n <= 3 && c.people > 15_000 || n <= 32 && c.country === 'PH' || n <= 90 && c.country === 'IN'
})
const rows = list.flatMap(c => {
  const raw = CITY[c.country]?.[c.name] ?? CITY[c.country]?.['*'] ?? REGION[c.country]?.[c.area] ?? (c.country === 'PH' ? 'tl' : spokenAt(c.country, c.name)[0]), lang = LONG[raw] ?? raw
  if (!lang || !nameOf(lang) || countryName(c.country) === c.country) return []
  return [[SAME[c.name] ?? (c.country === 'IN' ? c.name.normalize('NFD').replace(/\p{M}/gu, '') : c.name), c.country, +c.lat.toFixed(2), +c.lon.toFixed(2), lang, Math.round(c.people / 1000)]]
})
fs.writeFileSync('src/content/cities.json', '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n')
console.log(rows.length, 'cities in', new Set(rows.map(r => r[1])).size, 'countries')
const langs = {}; rows.forEach(r => { langs[r[4]] = (langs[r[4]] ?? 0) + 1 }); console.log(Object.entries(langs).sort((a, b) => b[1] - a[1]).map(x => x.join(' ')).join(', '))
