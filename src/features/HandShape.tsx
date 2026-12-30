import { memo } from 'react'
import { boundsOf } from '../core/handModel'
import { posed, shapeOfHand, type Pose, type Shape } from '../core/signLands'
import { typicalHand } from '../core/signs'
import { Hands } from './Hands'

/** The joints that are linked, finger by finger. */
export const BONES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]]

/** A letter's hand, centred in a square. Remembered, because the page around it is drawn again while the camera looks. */
export const HandShape = memo(function HandShape({ letter = '', shape, pose, size }: { letter?: string; /** Any other hand shape, turned by `pose`. */ shape?: Shape; pose?: Pose; size: number }) {
  const points = shape ? posed(shapeOfHand(shape), pose) : typicalHand(letter)!, [l, t, r, b] = boundsOf([{ points, unit: 1, tone: 'coral' }]), k = size / Math.max(r - l, b - t)
  const placed = points.map(p => [size / 2 + (p[0]! - (l + r) / 2) * k, size / 2 + (p[1]! - (t + b) / 2) * k, p[2]!])
  return <Hands hands={[{ points: placed, unit: k, tone: 'coral' }]} width={size} height={size} label="" />
})
