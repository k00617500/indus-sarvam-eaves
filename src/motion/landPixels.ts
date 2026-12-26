import { outlines } from '../core/map'

const W = 1440, H = 720
let picture: Uint8ClampedArray | undefined
const cache = new Map<number, [number, number][]>()
/** Whether a place is on land. The picture is drawn once from the country shapes stored in the app. */
export function isLand(lon: number, lat: number) {
  if (!picture) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    g.scale(W / 360, H / 180); g.fill(new Path2D(outlines), 'evenodd'); g.lineWidth = .5; g.stroke(new Path2D(outlines))
    picture = g.getImageData(0, 0, W, H).data
  }
  return picture[(Math.min(H - 1, Math.floor((90 - lat) * H / 180)) * W + Math.min(W - 1, Math.floor((lon + 180) * W / 360))) * 4 + 3]! > 110
}
/** Points on land, evenly spread over a sphere, `step` degrees apart. */
export function landPixels(step: number): [number, number][] {
  const old = cache.get(step)
  if (old) return old
  const out: [number, number][] = []
  for (let lat = 84; lat > -60; lat -= step) {
    // Fewer pixels toward the poles, where the circles are smaller.
    const n = Math.max(1, Math.round(360 * Math.cos(lat * Math.PI / 180) / step))
    for (let i = 0; i < n; i++) { const lon = -180 + (i + .5) * 360 / n; if (isLand(lon, lat)) out.push([lon, lat]) }
  }
  cache.set(step, out)
  return out
}

const STOPS = [[222, 244, 232], [128, 237, 153], [87, 204, 153], [56, 163, 165], [44, 112, 150], [150, 190, 214], [255, 255, 255]] as const
/** Mint at the middle, through green and teal to sea blue, then plain white at the edge. */
export const RAMP = Array.from({ length: 61 }, (_, i) => {
  const at = i / 60 * (STOPS.length - 1), a = STOPS[Math.floor(at)]!, b = STOPS[Math.min(STOPS.length - 1, Math.floor(at) + 1)]!, k = at % 1
  return `rgb(${a.map((v, j) => Math.round(v + (b[j]! - v) * k)).join()})`
})
