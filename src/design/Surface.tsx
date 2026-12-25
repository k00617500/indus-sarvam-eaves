import { useId } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg'
import { useIsDark } from './theme'

// A base colour and three soft lights, in night and day palettes.
const colors = {
  blue: [['#0B1140', '#3D4BFF', '#8F6BFF', '#1FA8FF'], ['#E3EAFF', '#9DB1FF', '#C7B2FF', '#A8DCFF']],
  violet: [['#1D0B36', '#8B3DF0', '#E05BD0', '#4B3BD8'], ['#F3E8FF', '#CE9BFF', '#FFB3EC', '#B8B0FF']],
  rose: [['#2A0A22', '#E0458F', '#FF7A59', '#8B2FB8'], ['#FFE8F1', '#FF9FC6', '#FFC3A8', '#DDAAF0']],
  aqua: [['#03222A', '#14B89C', '#2F8FE0', '#0C5E6E'], ['#E0FAF5', '#86E4CF', '#A9D4FF', '#B9F0DD']],
  soft: [['#14121F', '#40336B', '#2A2A55', '#1F1B33'], ['#F5F3FF', '#DDD2FF', '#E2E6FF', '#EFEAFF']],
  base: [['#11121B', '#262A45', '#1D2036', '#15172A'], ['#F7F9FF', '#DCE4FF', '#E8ECFF', '#F0F3FF']],
} as const
export type Tone = keyof typeof colors

const LIGHTS = [{ cx: '8%', cy: '0%', r: '75%', o: .8 }, { cx: '102%', cy: '24%', r: '62%', o: .62 }, { cx: '46%', cy: '112%', r: '70%', o: .66 }]

export function Surface({ tone = 'base' }: { tone?: Tone }) {
  const id = 'paint' + useId().replace(/[^a-z0-9]/gi, '')
  const dark = useIsDark()
  const [base, ...lights] = colors[tone][dark ? 0 : 1]
  return <View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { borderRadius: 30, borderWidth: 1, borderColor: dark ? '#FFFFFF17' : '#1718240F', overflow: 'hidden' }]}>
    <Svg width="100%" height="100%">
      <Defs>
        {lights.map((color, i) => <RadialGradient key={i} id={id + i} cx={LIGHTS[i]!.cx} cy={LIGHTS[i]!.cy} r={LIGHTS[i]!.r} fx={LIGHTS[i]!.cx} fy={LIGHTS[i]!.cy}>
          <Stop offset="0%" stopColor={color} stopOpacity={LIGHTS[i]!.o} />
          <Stop offset="55%" stopColor={color} stopOpacity={LIGHTS[i]!.o * .34} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>)}
      </Defs>
      <Rect width="100%" height="100%" fill={base} />
      {lights.map((_, i) => <Rect key={i} width="100%" height="100%" fill={'url(#' + id + i + ')'} />)}
    </Svg>
  </View>
}
