import type { Points } from './signs'

/** One hand to draw: x and y in the picture's own units, depth in shares of `unit`, smaller is nearer. */
export interface Drawn { points: Points; unit: number; tone: 'coral' | 'blue'; /** Where the forearm goes from the wrist. Without it, it follows the hand. */ arm?: readonly [number, number, number] }
/** Joints on their own scale: the palm is always .52 long and the middle of the box is at `x`, `y`. Depth grows towards the viewer. */
export interface Placed { joints: number[][]; scale: number; x: number; y: number; half: readonly [number, number]; deep: readonly [number, number]; tone: Drawn['tone'] }

const away = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, i) => v - b[i]!))
const ARM = .46
/** How far the skin reaches beyond a joint. */
export const SKIN = .13

/** Works out the size of a hand from its palm, because a fist and an open hand have different reaches, and adds the end of the forearm as joint 21. */
export function place({ points, unit, tone, arm }: Drawn): Placed {
  const raw = points.map(p => [p[0]! / unit, -p[1]! / unit, -p[2]!]), wrist = raw[0]!
  const knuckles = [5, 9, 13, 17].map(i => raw[i]!)
  const size = Math.max(.5, Math.min(2.4, Math.max(away(wrist, raw[9]!) / .52, away(raw[5]!, raw[17]!) / .36, away(wrist, raw[5]!) / .53)))
  const own = [0, 1, 2].map(k => wrist[k]! - knuckles.reduce((s, q) => s + q[k]!, 0) / 4), long = Math.hypot(...own) || 1
  const way = arm ? [arm[0] * .7 + own[0]! / long * .3, -arm[1] * .7 + own[1]! / long * .3, -arm[2] * .7 + own[2]! / long * .3] : own
  const reach = Math.hypot(...way) || 1
  const joints = [...raw, wrist.map((v, k) => v + way[k]! / reach * ARM * size)].map(p => p.map(v => v / size))
  const low = [0, 1, 2].map(k => Math.min(...joints.map(j => j[k]!)) - SKIN), high = [0, 1, 2].map(k => Math.max(...joints.map(j => j[k]!)) + SKIN)
  const x = (low[0]! + high[0]!) / 2, y = (low[1]! + high[1]!) / 2, scale = unit * size
  return { joints: joints.map(j => [j[0]! - x, j[1]! - y, j[2]!]), scale, x: x * scale, y: -y * scale, half: [(high[0]! - low[0]!) / 2, (high[1]! - low[1]!) / 2], deep: [low[2]!, high[2]!], tone }
}

/** The box around all the hands, as left, top, right and bottom. */
export function boundsOf(all: readonly Drawn[]): [number, number, number, number] {
  const p = all.map(place)
  return [Math.min(...p.map(h => h.x - h.half[0] * h.scale)), Math.min(...p.map(h => h.y - h.half[1] * h.scale)), Math.max(...p.map(h => h.x + h.half[0] * h.scale)), Math.max(...p.map(h => h.y + h.half[1] * h.scale))]
}
