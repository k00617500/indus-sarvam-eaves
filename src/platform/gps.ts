import * as Location from 'expo-location'
import type { Point } from '../core/map'
export async function gpsState(): Promise<'granted' | 'ask' | 'denied'> { const p = await Location.getForegroundPermissionsAsync(); return p.granted ? 'granted' : p.canAskAgain ? 'ask' : 'denied' }
export async function watchGps(update: (p: Point, metres: number) => void, fail: () => void) {
  if (!(await Location.requestForegroundPermissionsAsync()).granted) throw Error('Permission denied')
  const sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 20 },
    p => update({ lat: p.coords.latitude, lon: p.coords.longitude }, p.coords.accuracy ?? 0), fail)
  return () => sub.remove()
}
