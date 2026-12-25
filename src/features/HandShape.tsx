import Svg, { Line, Circle } from 'react-native-svg'
import type { Points } from '../core/signs'
import { useTheme } from '../design/theme'

/** The joints that are linked, finger by finger. */
export const BONES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]]

/** A hand drawn from its 21 points, centred in a square. Nearer parts are drawn last and brighter. */
export function HandShape({ points, size, mirror, label }: { points: Points; size: number; mirror?: boolean; label: string }) {
  const c = useTheme()
  const xs = points.map(p => p[0]! * (mirror ? -1 : 1)), ys = points.map(p => p[1]!)
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys)
  const k = size * .78 / Math.max(right - left, bottom - top), at = (i: number) => [size / 2 + (xs[i]! - (left + right) / 2) * k, size / 2 + (ys[i]! - (top + bottom) / 2) * k] as const
  const near = (i: number) => -points[i]![2]!, zs = points.map(p => -p[2]!), lo = Math.min(...zs), span = Math.max(...zs) - lo || 1
  const w = size / 22
  return <Svg width={size} height={size} accessibilityRole="image" accessibilityLabel={label}>
    {BONES.map(([a, b]) => ({ a, b, z: (near(a) + near(b)) / 2 })).sort((p, q) => p.z - q.z).map(({ a, b, z }) => { const [x1, y1] = at(a), [x2, y2] = at(b)
      return <Line key={a + '-' + b} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c.ink} strokeOpacity={.4 + .6 * (z - lo) / span} strokeWidth={w} strokeLinecap="round" /> })}
    {[4, 8, 12, 16, 20].map(i => <Circle key={i} cx={at(i)[0]} cy={at(i)[1]} r={w * .8} fill={c.accent} />)}
  </Svg>
}
