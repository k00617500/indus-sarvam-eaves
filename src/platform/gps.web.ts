import type { Point } from '../core/map'
export async function watchGps(update: (p: Point) => void, fail: () => void) {
  const id = navigator.geolocation.watchPosition(p => update({ lat: p.coords.latitude, lon: p.coords.longitude }), fail,
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 5000 })
  return () => navigator.geolocation.clearWatch(id)
}
