import type { Point } from '../core/map'
import { gpsState, watchGps } from '../platform/gps'

/** One position, or null. Without `ask` it never opens a permission question. */
export async function findMe(ask: boolean): Promise<Point | null> {
  // Someone who switched location off on the map is not found without asking.
  if (!ask && globalThis.localStorage?.getItem('eaves-location') === 'no') return null
  const state = await gpsState().catch(() => 'denied' as const)
  if (state === 'denied' || (state === 'ask' && !ask)) return null
  return new Promise(done => {
    let stop: (() => void) | undefined, over = false
    const end = (p: Point | null) => { if (over) return; over = true; clearTimeout(timer); stop?.(); done(p) }
    const timer = setTimeout(() => end(null), 9000)
    void watchGps(p => end(p), () => end(null)).then(fn => { stop = fn; if (over) fn() }, () => end(null))
  })
}
