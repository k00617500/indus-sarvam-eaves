import Svg, { Circle, G, Polygon, Polyline } from 'react-native-svg'
import type { Points } from '../core/signs'
import { useTheme } from '../design/theme'

/** The joints that are linked, finger by finger. */
export const BONES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]]
const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]] as const
const PALM = [0, 1, 5, 9, 13, 17]

/** A soft, filled hand from its 21 points. Parts that are nearer are drawn later. `size` is wrist to fingertips. */
export function HandArt({ points, size, fill, edge, tip, active }: { points: Points; size: number; fill: string; edge: string; tip: string; /** The finger being shown, 0 is the thumb. */ active?: number }) {
  const w = size * .15, xy = (i: number) => `${points[i]![0]!.toFixed(1)},${points[i]![1]!.toFixed(1)}`
  const deep = (ids: readonly number[]) => ids.reduce((s, i) => s + points[i]![2]!, 0) / ids.length
  const parts = [
    { z: deep(PALM), id: 'palm', art: <G key="palm"><Polygon points={PALM.map(xy).join(' ')} fill={edge} stroke={edge} strokeWidth={w * 1.55} strokeLinejoin="round" /><Polygon points={PALM.map(xy).join(' ')} fill={fill} stroke={fill} strokeWidth={w * 1.15} strokeLinejoin="round" /></G> },
    ...FINGERS.map((f, n) => ({ z: deep(f.slice(1)) - .001, id: 'f' + n, art: <G key={n}>
      <Polyline points={f.map(xy).join(' ')} fill="none" stroke={edge} strokeWidth={w * 1.38} strokeLinecap="round" strokeLinejoin="round" />
      <Polyline points={f.map(xy).join(' ')} fill="none" stroke={active === n ? tip : fill} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={points[f[3]]![0]!} cy={points[f[3]]![1]!} r={w * .26} fill={active === n ? edge : tip} />
    </G> })),
  ]
  return <G>{parts.sort((a, b) => b.z - a.z).map(p => p.art)}</G>
}

/** A hand centred in a square. */
export function HandShape({ points, size, mirror, label }: { points: Points; size: number; mirror?: boolean; label: string }) {
  const c = useTheme()
  const xs = points.map(p => p[0]! * (mirror ? -1 : 1)), ys = points.map(p => p[1]!)
  const left = Math.min(...xs), top = Math.min(...ys), wide = Math.max(...xs) - left, tall = Math.max(...ys) - top, k = size * .74 / Math.max(wide, tall)
  const placed = points.map((p, i) => [size / 2 + (xs[i]! - left - wide / 2) * k, size / 2 + (ys[i]! - top - tall / 2) * k, p[2]!])
  return <Svg width={size} height={size} {...(label ? { accessibilityRole: 'image', accessibilityLabel: label } : { 'aria-hidden': true })}><HandArt points={placed} size={k} fill={c.ink} edge={c.panel} tip={c.accent} /></Svg>
}
