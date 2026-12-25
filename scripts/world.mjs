// Builds the world language catalogue from Glottolog (CC BY 4.0).
// Usage: node scripts/world.mjs path/to/languages.csv
// Source: https://github.com/glottolog/glottolog-cldf (cldf/languages.csv)
import { readFileSync, writeFileSync } from 'node:fs'

const rows = readFileSync(process.argv[2], 'utf8').split('\n')
const split = line => (line.match(/("([^"]|"")*"|[^,]*)(,|$)/g) ?? []).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replaceAll('""', '"'))
const head = split(rows[0])
const col = n => head.indexOf(n)
const out = []
for (const line of rows.slice(1)) {
  const r = split(line)
  if (r[col('Level')] !== 'language' || !r[col('ISO639P3code')]) continue
  out.push([r[col('Name')], r[col('ISO639P3code')], r[col('Macroarea')], r[col('Countries')].replaceAll(';', ' ')])
}
out.sort((a, b) => a[0].localeCompare(b[0]))
writeFileSync('src/content/world.json', JSON.stringify(out))
console.log(out.length, 'languages;', new Set(out.flatMap(l => l[3].split(' ').filter(Boolean))).size, 'countries')
