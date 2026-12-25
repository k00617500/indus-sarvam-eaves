import shapes from '../content/atlas.json'

export interface Point { lat: number; lon: number }
export const roundPin = (p: Point): Point => ({ lat: Math.round(p.lat * 10) / 10, lon: Math.round(p.lon * 10) / 10 })
export const pinLabel = (p: Point) => `${Math.abs(p.lat).toFixed(1)}°${p.lat < 0 ? 'S' : 'N'}  ${Math.abs(p.lon).toFixed(1)}°${p.lon < 0 ? 'W' : 'E'}`

export function viewport(center: Point, zoom: number) {
  const width = 360 / zoom, height = 180 / zoom
  const x = Math.max(0, Math.min(360 - width, 180 + center.lon - width / 2))
  const y = Math.max(0, Math.min(180 - height, 90 - center.lat - height / 2))
  return { x, y, width, height }
}
export const outlines = shapes.map(shape => shape.rings.map(r => 'M' + r.join('L') + 'Z').join('')).join('')

// Even-odd containment uses the same projected outlines as the visible map.
export function countryAt(p: Point) {
  const x = 180 + p.lon, y = 90 - p.lat
  return shapes.find(s => {
    let inside = false
    for (const ring of s.rings) {
      let prev = ring[ring.length - 1]!
      for (const curr of ring) {
        const [a,b] = prev as [number,number], [u,v] = curr as [number,number]
        if ((b > y) !== (v > y) && x < (u-a) * (y-b) / (v-b) + a) inside = !inside
        prev = curr
      }
    }
    return inside
  })?.name
}
