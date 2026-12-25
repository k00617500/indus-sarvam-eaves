import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, View } from 'react-native'
import { useTheme } from '../design/theme'
import { useReducedMotion } from './useReducedMotion'

/** Resting heights of the seven sound bars, then the lengths of the three lines of text, as a share of the art. */
const SOUND = [.16, .4, .72, 1, .62, .34, .16]
const TEXT = [.62, .84, .44]

/** Two quiet drawings made of the same rounded bar: upright bars for sound, level bars for text on a sign. */
export function SignalArt({ scan, width }: { scan: boolean; width: number }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduced) { t.setValue(0); return }
    const go = (toValue: number) => Animated.timing(t, { toValue, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' })
    const loop = Animated.loop(Animated.sequence([go(1), go(0)]))
    loop.start()
    return () => loop.stop()
  }, [reduced, t])
  const height = width * .5, bar = Math.max(5, Math.round(width * .034))
  const between = (a: number, b: number) => t.interpolate({ inputRange: [0, 1], outputRange: [a, b] })
  if (!scan) return <View aria-hidden pointerEvents="none" style={{ width, height, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: bar }}>
    {SOUND.map((h, i) => <Animated.View key={i} style={{ width: bar, height: Math.max(bar, height * .8 * h), borderRadius: bar, backgroundColor: c.ink, opacity: .35 + .65 * h, transform: [{ scaleY: i % 2 ? between(1, .62) : between(.7, 1) }] }} />)}
  </View>
  const box = height * .86, corner = { position: 'absolute', width: box * .2, height: box * .2, borderColor: c.ink } as const, line = 1.5
  return <View aria-hidden pointerEvents="none" style={{ width, height, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
    <View style={{ width: box * 1.24, height: box, alignItems: 'flex-start', justifyContent: 'center', gap: bar, paddingHorizontal: box * .22 }}>
      <View style={[corner, { left: 0, top: 0, borderLeftWidth: line, borderTopWidth: line, borderTopLeftRadius: 12 }]} />
      <View style={[corner, { right: 0, top: 0, borderRightWidth: line, borderTopWidth: line, borderTopRightRadius: 12 }]} />
      <View style={[corner, { left: 0, bottom: 0, borderLeftWidth: line, borderBottomWidth: line, borderBottomLeftRadius: 12 }]} />
      <View style={[corner, { right: 0, bottom: 0, borderRightWidth: line, borderBottomWidth: line, borderBottomRightRadius: 12 }]} />
      {TEXT.map((w, i) => <Animated.View key={i} style={{ width: `${w * 100}%`, height: bar, borderRadius: bar, backgroundColor: c.ink, opacity: i === 1 ? between(1, .4) : between(.4, i ? .7 : 1) }} />)}
    </View>
  </View>
}
