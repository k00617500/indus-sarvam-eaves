/** Addresses from OpenStreetMap's Nominatim. Asked only when the person searches or picks a place, one at a time. */
import type { Point } from '../core/map'

const HOST = 'https://nominatim.openstreetmap.org/'
export interface Found extends Point { name: string; address: string; /** How wide the place is, in degrees. */ span: number }
interface Row { lat: string; lon: string; name?: string; display_name?: string; boundingbox?: string[]; importance?: number; category?: string }
let last = 0
async function ask(path: string, signal?: AbortSignal) {
  // Their rule is one request a second.
  const wait = last + 1100 - Date.now(); last = Math.max(Date.now(), last + 1100)
  if (wait > 0) await new Promise(r => setTimeout(r, wait))
  signal?.throwIfAborted()
  const stop = AbortSignal.timeout(12_000)
  const r = await fetch(HOST + path, { signal: signal ? AbortSignal.any([signal, stop]) : stop, referrerPolicy: 'origin' })
  if (!r.ok) throw new Error('The address service is busy. Try again in a moment.')
  return r.json()
}
const read = (r: Row): Found => {
  const [name = '', ...rest] = (r.display_name ?? '').split(', '), box = (r.boundingbox ?? []).map(Number)
  return { lat: +r.lat, lon: +r.lon, name: r.name || name, address: rest.join(', ') || name, span: box.length === 4 ? Math.max(box[1]! - box[0]!, box[3]! - box[2]!) : .01 }
}
const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const words = (t: string) => plain(t).split(' ').map(w => (w === 'parque' ? 'park' : w)).sort().join(' ')
/** A place whose whole name was typed comes first, then towns, parks and sights before shops inside them, then the best known. */
export function rank(text: string, rows: Row[]) {
  const want = words(text.split(',')[0]!)
  const points = (r: Row) => {
    const names = [r.name ?? '', (r.display_name ?? '').split(',')[0]!].map(words)
    return Number(names.includes(want)) * 2 + Number(['place', 'boundary', 'leisure', 'historic', 'natural', 'railway', 'aeroway'].includes(r.category ?? '')) + (r.importance ?? 0)
  }
  return [...rows].sort((a, b) => points(b) - points(a))
}
export const findAddress = async (text: string, signal?: AbortSignal) =>
  rank(text, (await ask('search?format=jsonv2&limit=6&accept-language=en&q=' + encodeURIComponent(text), signal)) as Row[]).map(read)
export const addressAt = async (p: Point, signal?: AbortSignal) => {
  const r = await ask(`reverse?format=jsonv2&zoom=18&accept-language=en&lat=${p.lat.toFixed(5)}&lon=${p.lon.toFixed(5)}`, signal) as Row & { error?: string }
  return r.error ? undefined : read(r)
}
