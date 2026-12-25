import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, View } from 'react-native'
import Svg, { Circle, G, Path, Rect, Text } from 'react-native-svg'
import { useTheme } from '../design/theme'
import { useReducedMotion } from './useReducedMotion'

// A family of intersecting sound waves sampled along a shared axis.
const waves = Array.from({ length: 23 }, (_, i) => {
  const phase = i * Math.PI / 22
  return Array.from({ length: 101 }, (__, j) => {
    const x = j / 100
    const y = 68 + 51 * Math.sin(x * Math.PI) * Math.sin(8.3 * x + phase * 1.5) * Math.cos(phase * .64 - x)
    return (j ? 'L' : 'M') + (8 + 244 * x).toFixed(1) + ' ' + y.toFixed(1)
  }).join('')
})
export function SignalArt({ scan, width }: { scan: boolean; width: number }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduced) { t.setValue(.5); return }
    const animate = (toValue: number) => Animated.timing(t, { toValue, duration: scan ? 1900 : 1450, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' })
    const loop = Animated.loop(Animated.sequence([animate(1), animate(0)]))
    loop.start()
    return () => loop.stop()
  }, [reduced, scan, t])
  const height = width * 136 / 260
  const range = (a: number, b: number) => t.interpolate({ inputRange: [0,1], outputRange: [a,b] })
  return <View aria-hidden pointerEvents="none" style={{ width, height, alignSelf: 'center', justifyContent: 'center' }}>
    {scan ? <>
      <Svg width={width} height={height} viewBox="0 0 260 136">
        <G stroke={c.purple} strokeWidth={3} strokeLinecap="round" fill="none">
          <Path d="M42 40V26Q42 16 52 16H69 M191 16H208Q218 16 218 26V40 M42 96V110Q42 120 52 120H69 M191 120H208Q218 120 218 110V96" />
        </G>
        <G rotation={-12} origin="102,61">
          <Rect x={62} y={15} width={85} height={86} rx={20} fill={c.purple} />
          <Text x={105} y={75} textAnchor="middle" fontSize={51} fill={c.lilac}>A</Text>
        </G>
        <G rotation={10} origin="153,80">
          <Rect x={116} y={36} width={83} height={86} rx={20} fill={c.card} fillOpacity={.88} stroke={c.card} strokeWidth={2}/>
          <Text x={157} y={96} textAnchor="middle" fontSize={48} fill={c.purple}>文</Text>
        </G>
      </Svg>
      <Animated.View style={{ position: 'absolute', left: '10%', right: '10%', height: 2, backgroundColor: c.purple, transform: [{ translateY: range(-height * .35,height * .35) }] }}/>
    </> : <>
      {[false,true].map(reverse => <Animated.View key={String(reverse)} style={{ position: 'absolute', transform: [
        { scaleX: reverse ? -1 : 1 }, { scaleY: reverse ? range(-.65,-1) : range(1,.72) },
      ] }}>
        <Svg width={width} height={height} viewBox="0 0 260 136">
          {waves.map((d,i) => <Path key={i} d={d} fill="none" stroke={reverse ? c.violet : c.blue} strokeOpacity={reverse ? .54 : .78} strokeWidth={1.25} />)}
          {Array.from({ length: 25 }, (_,i) => <Circle key={i} cx={10+i*10} cy={68} r={1.3} fill={c.blue} />)}
        </Svg>
      </Animated.View>)}
    </>}
  </View>
}
