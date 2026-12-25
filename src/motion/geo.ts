import { LAND } from '../content/land'

export const MANILA: [number, number] = [120.98, 14.6]
export const CITIES: [string, number, number][] = [['Delhi', 77.21, 28.61], ['Mumbai', 72.88, 19.08], ['Chennai', 80.27, 13.08], ['Kolkata', 88.36, 22.57], ['Bengaluru', 77.59, 12.97]]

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
