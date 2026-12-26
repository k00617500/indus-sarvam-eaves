import { LAND } from '../content/land'

export const CITIES: [string, number, number][] = [
  ['Vancouver', -123.12, 49.28], ['Mexico City', -99.13, 19.43], ['São Paulo', -46.63, -23.55],
  ['Accra', -.2, 5.6], ['Paris', 2.35, 48.86], ['Nairobi', 36.82, -1.29], ['Dubai', 55.27, 25.2],
  ['Singapore', 103.82, 1.35], ['Tokyo', 139.7, 35.7], ['Manila', 120.98, 14.6], ['Sydney', 151.21, -33.87],
]

/** Where a point on a turning globe lands on screen. z below 0 is the far side. */
export function project(lon: number, lat: number, turn: number, radius: number, tilt = 0.32) {
  const a = ((lon + turn) * Math.PI) / 180, b = (lat * Math.PI) / 180
  const x = Math.cos(b) * Math.sin(a), y = Math.sin(b), z = Math.cos(b) * Math.cos(a)
  return { x: x * radius, y: -(y * Math.cos(tilt) - z * Math.sin(tilt)) * radius, z: y * Math.sin(tilt) + z * Math.cos(tilt) }
}
export function eachLand(f: (lon: number, lat: number) => void) {
  for (let i = 0; i < LAND.length; i += 2) f(LAND[i]!, LAND[i + 1]!)
}
/** Flat map position in 0..1 for both axes. */
export const flat = (lon: number, lat: number) => ({ x: (lon + 180) / 360, y: (80 - lat) / 138 })

/** Magnify angular distance on the sphere so the horizon stays curved at every zoom. */
export function lens(x: number, y: number, z: number, zoom: number) {
  if (zoom === 1 || z <= 0) return { x, y, z }
  const distance = Math.acos(Math.min(1, z))
  if (distance * zoom >= Math.PI / 2) return { x: 0, y: 0, z: -1 }
  const scale = distance < 1e-6 ? zoom : Math.sin(distance * zoom) / Math.sin(distance)
  return { x: x * scale, y: y * scale, z: Math.cos(distance * zoom) }
}
