import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, View } from 'react-native'
import { useTheme } from '../design/theme'
import { useReducedMotion } from './useReducedMotion'

/** A short accent line that draws itself under each page title. */
export function Rule() {
  const c = useTheme()
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const run = Animated.timing(t, { toValue: 1, duration: reduced ? 0 : 700, delay: reduced ? 0 : 160, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' })
    run.start()
    return () => run.stop()
  }, [reduced])
  return <View accessible={false} style={{ height: 2, width: 40, marginTop: 4, overflow: 'hidden' }}>
    <Animated.View style={{ height: 2, width: 40, backgroundColor: c.accent, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }] }} />
  </View>
}
