import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, View } from 'react-native'
import { useReducedMotion } from './useReducedMotion'

/** Rings that travel outwards while the microphone is open, or breathe slowly when idle. */
export function Pulse({ size, color, fast }: { size: number; color: string; fast: boolean }) {
  const reduced = useReducedMotion()
  const rings = useRef([0, 1, 2].map(() => new Animated.Value(0))).current
  useEffect(() => {
    if (reduced) return
    const length = fast ? 1600 : 3600
    const loops = rings.map((v, i) => {
      v.setValue(0)
      return Animated.sequence([Animated.delay((length / 3) * i), Animated.loop(Animated.timing(v, { toValue: 1, duration: length, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }))])
    })
    loops.forEach(l => l.start())
    return () => loops.forEach(l => l.stop())
  }, [fast, reduced])
  return <View pointerEvents="none" accessible={false} style={{ position: 'absolute', width: size, height: size }}>
    {rings.map((v, i) => <Animated.View key={i} style={{ position: 'absolute', width: size, height: size, borderRadius: size, borderWidth: 1.5, borderColor: color,
      opacity: v.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.6, 0] }),
      transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.1] }) }] }} />)}
  </View>
}
