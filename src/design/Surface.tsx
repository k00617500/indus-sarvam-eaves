import { useId } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg'
import { useIsDark } from './theme'

// Top light, middle, lower edge and reflected light, in night and day palettes.
const colors = {
  blue: [['#999CFF','#071038','#535BFF','#708BFF'],['#87ADFF','#DFEDFF','#97A6FF','#799AFF']],
  violet: [['#D68AFF','#210D38','#AF4ECC','#D577FF'],['#E7A5FF','#F4E6FF','#C49BFF','#BD85F4']],
  rose: [['#FF78BB','#300D26','#B62E89','#DE68D8'],['#FFACD1','#FFE7F4','#F0A1E8','#E082D6']],
  aqua: [['#53DCC8','#04232E','#247892','#4DE6EA'],['#7CDCCD','#E0FBF8','#95D7F8','#70CFCF']],
  soft: [['#594585','#191526','#383055','#7362A0'],['#D3C2FF','#F5F3FF','#DDD3FF','#C8BEF3']],
  base: [['#393C5B','#10111A','#292C49','#525878'],['#CAD9FF','#F7F9FF','#D6DDFF','#B8C7FA']],
} as const
export type Tone = keyof typeof colors

export function Surface({ tone = 'base' }: { tone?: Tone }) {
  const id = 'paint' + useId().replace(/[^a-z0-9]/gi,'')
  const [top, center, bottom, side] = colors[tone][useIsDark() ? 0 : 1]
  const quiet = tone === 'base' || tone === 'soft'
  return <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={top} />
          <Stop offset={quiet ? '14%' : '36%'} stopColor={center} />
          <Stop offset={quiet ? '89%' : '64%'} stopColor={center} />
          <Stop offset="100%" stopColor={bottom} />

        </LinearGradient>
        <LinearGradient id={id+'rim'} x1="0%" x2="100%" y1="0%" y2="0%">
          <Stop offset="0%" stopColor={side} stopOpacity={.65} />
          <Stop offset="3%" stopColor={side} stopOpacity={.28} />
          <Stop offset="13%" stopColor={side} stopOpacity={0} />
          <Stop offset="85%" stopColor={side} stopOpacity={0} />
          <Stop offset="98%" stopColor={side} stopOpacity={.32} />
          <Stop offset="100%" stopColor={side} stopOpacity={.64} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={'url(#'+id+')'} />
      <Rect width="100%" height="100%" fill={'url(#'+id+'rim)'} />
    </Svg>
  </View>
}
