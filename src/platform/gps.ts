import * as Location from 'expo-location'
import type { Point } from '../core/map'
export async function watchGps(update: (p: Point) => void, fail: () => void) {
  if (!(await Location.requestForegroundPermissionsAsync()).granted) throw Error('Permission denied')
  const sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 20 },
    p => update({ lat: p.coords.latitude, lon: p.coords.longitude }), fail)
  return () => sub.remove()
}
