import { View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Polyline, Stop } from 'react-native-svg'
import { fleshed, type Frame } from '../core/handBody'
import type { Points } from '../core/signs'

/** One hand in the picture. `tone` 0 is coral to lilac, 1 is blue to white. */
export interface StageHand { points: Points; tone: number }
export interface StageProps { hands: readonly StageHand[]; frame: Frame; width: number; height: number; label: string; /** Changes when another sign is shown. */ name: string; trail?: readonly (readonly [number, number])[] }
const FINGERS = [0, 1, 2, 3, 4], PALM = [0, 1, 5, 9, 13, 17]

/** The joints that are linked, finger by finger. */
export const BONES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]]

/** Used where three.js cannot draw. Phones without the browser get the same hands as flat, soft shapes. */
export function FlatHands({ hands, frame, width, height, label, trail }: StageProps) {
  return <View accessible={!!label} accessibilityRole="image" accessibilityLabel={label}>
    <Svg width={width} height={height} viewBox={`${frame.x - frame.wide / 2} ${frame.y - frame.tall / 2} ${frame.wide} ${frame.tall}`}>
      <Defs>
        <LinearGradient id="hand0" x1="0" y1="1" x2="0" y2="0"><Stop offset="0" stopColor="#FFDCD2" /><Stop offset=".35" stopColor="#FF8A70" /><Stop offset="1" stopColor="#D9C4F5" /></LinearGradient>
        <LinearGradient id="hand1" x1="0" y1="1" x2="0" y2="0"><Stop offset="0" stopColor="#2F6BFF" /><Stop offset="1" stopColor="#F4F8FF" /></LinearGradient>
      </Defs>
      {[...hands].reverse().map(({ points, tone }) => {
        const { joints, unit } = fleshed(points), at = (i: number) => `${joints[i]![0]},${joints[i]![1]}`, fill = `url(#hand${tone})`
        return [<Path key={'p' + tone} d={`M${PALM.map(at).join('L')}Z`} fill={fill} stroke={fill} strokeWidth={unit * .15} strokeLinejoin="round" />,
          ...FINGERS.map(f => <Polyline key={tone + '-' + f} points={[1, 2, 3, 4].map(i => at(f * 4 + i)).join(' ')} fill="none" stroke={fill} strokeWidth={unit * .125} strokeLinecap="round" strokeLinejoin="round" />)]
      })}
      {trail && trail.length > 1 && <Polyline points={trail.map(p => p.join(',')).join(' ')} fill="none" stroke="#FFFFFF" strokeWidth={frame.wide / 60} strokeLinecap="round" strokeLinejoin="round" />}
    </Svg>
  </View>
}
