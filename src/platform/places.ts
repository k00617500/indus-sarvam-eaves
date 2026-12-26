/** Addresses from OpenStreetMap's Nominatim. Asked only when the person searches or picks a place, one at a time. */
import type { Point } from '../core/map'

const HOST = 'https://nominatim.openstreetmap.org/'
export interface Found extends Point { name: string; address: string; /** How wide the place is, in degrees. */ span: number }
interface Row { lat: string; lon: string; name?: string; display_name?: string; boundingbox?: string[]; importance?: number }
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
export const findAddress = async (text: string, signal?: AbortSignal) =>
  ((await ask('search?format=jsonv2&limit=6&accept-language=en&q=' + encodeURIComponent(text), signal)) as Row[]).sort((a, b) => (b.importance ?? 0) - (a.importance ?? 0)).map(read) // The best known place first.
export const addressAt = async (p: Point, signal?: AbortSignal) => {
  const r = await ask(`reverse?format=jsonv2&zoom=18&accept-language=en&lat=${p.lat.toFixed(5)}&lon=${p.lon.toFixed(5)}`, signal) as Row & { error?: string }
  return r.error ? undefined : read(r)
}
