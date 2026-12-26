import type { Points } from './signs'

/** The part of the drawing that is shown: its middle and its size, in the same units as the points. */
export interface Frame { x: number; y: number; wide: number; tall: number }
type Joint = [x: number, y: number, z: number, r: number]
/** Bone lengths and joint radii of an ordinary hand, as shares of its length. Thumb first. */
const BONE = [[.19, .15, .12], [.21, .13, .1], [.23, .15, .11], [.21, .14, .1], [.16, .1, .09]] as const
const ROUND = [[.094, .08, .07, .056], [.076, .069, .061, .05], [.078, .071, .063, .051], [.075, .068, .06, .049], [.066, .059, .052, .043]] as const
const gap = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!)

/** Length of the whole hand, judged from the palm, which does not change when fingers fold. */
export const lengthOf = (p: Points) => (gap(p[0]!, p[5]!) / .54 + gap(p[0]!, p[9]!) / .54 + gap(p[0]!, p[17]!) / .49 + gap(p[5]!, p[17]!) / .42) / 4 || 1

/** Gives 21 points a body. Bones that the camera or a blend made too short or too long are set right, so fingers keep their length while they move. */
export function fleshed(p: Points): { joints: Joint[]; arm: [number, number, number]; unit: number } {
  const unit = lengthOf(p), joints = p.map(q => [q[0]!, q[1]!, q[2]!, unit] as Joint)
  for (let f = 0; f < 5; f++) for (let i = 0; i < 4; i++) {
    const at = f * 4 + 1 + i
    joints[at]![3] = ROUND[f]![i]! * unit
    if (!i) continue
    const a = p[at - 1]!, b = p[at]!, long = gap(a, b) || 1e-6, want = BONE[f]![i - 1]! * unit, k = Math.max(want * .86, Math.min(want * (f ? 1.12 : 1.5), long)) / long, from = joints[at - 1]!
    for (const n of [0, 1, 2] as const) joints[at]![n] = from[n] + (b[n]! - a[n]!) * k
  }
  // The forearm goes on from the palm, and hangs a little towards the ground.
  const mid = [0, 1, 2].map(n => (p[5]![n]! + p[9]![n]! + p[13]![n]! + p[17]![n]!) / 4 - p[0]![n]!), long = Math.hypot(...mid) || 1, way = mid.map((v, n) => -v / long + (n === 1 ? .28 : 0)), size = Math.hypot(...way) || 1
  return { joints, arm: [0, 1, 2].map(n => p[0]![n]! + way[n]! / size * unit * .42) as [number, number, number], unit }
}

/** The frame that holds every moment of a movement, so the picture does not zoom while it plays. */
export function framed(moments: readonly Points[], room = .11): Frame {
  const xs: number[] = [], ys: number[] = []
  let unit = 0
  for (const p of moments) { const b = fleshed(p); unit = Math.max(unit, b.unit); for (const j of b.joints) { xs.push(j[0]); ys.push(j[1]) } xs.push((p[0]![0]! + b.arm[0]) / 2); ys.push((p[0]![1]! + b.arm[1]) / 2) }
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return { x: (l + r) / 2, y: (t + b) / 2, wide: r - l + unit * room * 2, tall: b - t + unit * room * 2 }
}
