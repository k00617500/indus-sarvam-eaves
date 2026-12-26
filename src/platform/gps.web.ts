import type { Point } from '../core/map'
/** Whether the browser already allows location: then it can start without asking. */
export async function gpsState(): Promise<'granted' | 'ask' | 'denied'> {
  try { const s = (await navigator.permissions.query({ name: 'geolocation' })).state; return s === 'prompt' ? 'ask' : s } catch { return 'ask' }
}
export async function watchGps(update: (p: Point, metres: number) => void, fail: () => void) {
  const id = navigator.geolocation.watchPosition(p => update({ lat: p.coords.latitude, lon: p.coords.longitude }, p.coords.accuracy), fail,
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 })
  return () => navigator.geolocation.clearWatch(id)
}
