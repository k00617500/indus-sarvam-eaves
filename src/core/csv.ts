import { parseData, type Data } from './data'
import { PHRASES } from '../content/phrases'

const HEAD = ['section', 'item', 'language', 'date', 'text', 'meaning', 'result', 'record'] as const
/** Text that a spreadsheet would run as a formula gets a leading mark. */
const cell = (v: string) => { const s = /^[=+\-@\t\r]/.test(v) ? "'" + v : v; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
const text = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')

/** One row for each thing kept, readable in a spreadsheet. The last column holds the exact record, so the file can be restored. */
export function toCsv(data: Data): string {
  const d: Data = { ...data, profile: { ...data.profile, account: undefined } }
  const rows: string[][] = []
  for (const [section, value] of Object.entries(d)) {
    const list: [string, unknown][] = Array.isArray(value) ? value.map((v, i) => [String(i), v]) : value && typeof value === 'object' ? Object.entries(value).filter(([, v]) => v !== undefined) : [['', value]]
    if (!list.length) continue
    for (const [item, v] of list) {
      const r = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, phrase = PHRASES.find(p => p.id === r.id)
      rows.push([section, item, text(r.lang) || (section === 'skills' || section === 'book' ? item.split(':')[0]! : ''), typeof r.at === 'number' ? new Date(r.at).toISOString() : '',
        text(r.native) || phrase?.en || text(r.name) || text(typeof v === 'object' ? '' : v), text(r.meaning) || text(r.source), typeof r.correct === 'boolean' ? (r.correct ? 'right' : 'wrong') : typeof r.p === 'number' ? `${Math.round(r.p * 100)}% likely known` : '', JSON.stringify(v)])
    }
  }
  // The mark at the start tells Excel the file is Unicode.
  return '\ufeff' + [HEAD.join(','), ...rows.map(r => [...r.slice(0, -1).map(cell), `"${r.at(-1)!.replace(/"/g, '""')}"`].join(','))].join('\r\n') + '\r\n'
}

export function readCsv(csv: string): string[][] {
  const out: string[][] = [[]]
  let now = '', quoted = false
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i]!
    if (quoted) { if (ch !== '"') now += ch; else if (csv[i + 1] === '"') { now += '"'; i++ } else quoted = false }
    else if (ch === '"') quoted = true
    else if (ch === ',') { out.at(-1)!.push(now); now = '' }
    else if (ch === '\n') { out.at(-1)!.push(now); now = ''; out.push([]) }
    else if (ch !== '\r') now += ch
  }
  if (now || out.at(-1)!.length) out.at(-1)!.push(now); else out.pop()
  return out
}

/** A backup in either form, checked the same way as any saved data. */
export function fromBackup(raw: string): Data | null {
  const s = raw.replace(/^\ufeff/, '').trim()
  if (s.startsWith('{')) return parseData(s)
  if (s.length > 4_000_000) return null
  const [head, ...rows] = readCsv(s)
  if (head?.join() !== HEAD.join()) return null
  const out: Record<string, unknown> = Object.create(null)
  try {
    for (const r of rows) {
      const [section, item] = r as [string, string], v = JSON.parse(r[7]!) as unknown
      if (!/^[a-z]+$/i.test(section)) return null
      if (item === '') out[section] = v
      else if (['heard', 'attempts', 'saved', 'history', 'spots', 'signs', 'visited', 'hidden', 'taught'].includes(section)) (out[section] ??= [] as unknown[]) && (out[section] as unknown[]).push(v)
      else Object.defineProperty(out[section] ??= {}, item, { value: v, enumerable: true, configurable: true, writable: true })
    }
  } catch { return null }
  return parseData(JSON.stringify(out))
}
