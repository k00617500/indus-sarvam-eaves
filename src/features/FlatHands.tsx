import { View } from 'react-native'
import Svg, { Defs, G, LinearGradient, Polygon, Polyline, Stop } from 'react-native-svg'
import { place, type Drawn } from '../core/handModel'

export interface HandsProps { hands: readonly Drawn[]; width: number; height: number; /** Empty when words beside it already say it. */ label: string }
const TONES = { coral: ['#F6F1F0', '#FF8468', '#C6A4DC', '#FBEFF1'], blue: ['#0B3DFF', '#2E68FF', '#8FB2FF', '#F4F7FF'] } as const
const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]] as const
const PALM = [0, 1, 5, 9, 13, 17]

/** Soft hands with one gradient from wrist to fingertips. Used where the 3D version cannot run. */
export function FlatHands({ hands, width, height, label }: HandsProps) {
  return <View><Svg width={width} height={height} {...(label ? { accessibilityRole: 'image', accessibilityLabel: label } : { 'aria-hidden': true })}>
    {hands.map((h, n) => {
      const p = place(h), at = p.joints.map(j => [p.x + j[0]! * p.scale, p.y - j[1]! * p.scale] as const), xy = (i: number) => `${at[i]![0].toFixed(1)},${at[i]![1].toFixed(1)}`
      const id = `hand-${h.tone}-${n}`, far = [8, 12, 16, 20].reduce((b, i) => p.joints[i]![1]! > p.joints[b]![1]! ? i : b, 12), w = p.scale * .105
      const parts = FINGERS.map((f, i) => ({ z: f.slice(1).reduce((s, k) => s + p.joints[k]![2]!, 0) / 3, art: <G key={i}><Polyline points={f.map(xy).join(' ')} fill="none" stroke="#0B0B0D" strokeOpacity={.35} strokeWidth={w * 1.14} strokeLinecap="round" strokeLinejoin="round" /><Polyline points={f.map(xy).join(' ')} fill="none" stroke={`url(#${id})`} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></G> }))
      const palm = { z: PALM.reduce((s, k) => s + p.joints[k]![2]!, 0) / 6, art: <G key="palm"><Polyline points={`${xy(21)} ${xy(0)}`} stroke={`url(#${id})`} strokeWidth={w * 2.3} strokeLinecap="round" /><Polygon points={PALM.map(xy).join(' ')} fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth={w * 1.2} strokeLinejoin="round" /></G> }
      return <G key={n}>
        <Defs><LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={at[21]![0]} y1={at[21]![1]} x2={at[far]![0]} y2={at[far]![1]}>{TONES[h.tone].map((color, i) => <Stop key={i} offset={[.15, .45, .78, 1][i]} stopColor={color} />)}</LinearGradient></Defs>
        {[...parts, palm].sort((a, b) => a.z - b.z).map(x => x.art)}
      </G>
    })}
  </Svg></View>
}
