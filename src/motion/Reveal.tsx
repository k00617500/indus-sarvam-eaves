import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native'
import { useReducedMotion } from './useReducedMotion'

const native = Platform.OS !== 'web'

/** Content rises into place. `index` staggers neighbours. */
export function Reveal({ children, index = 0, style }: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const run = Animated.timing(t, { toValue: 1, duration: reduced ? 0 : 420, delay: reduced ? 0 : Math.min(index, 8) * 70, easing: Easing.out(Easing.cubic), useNativeDriver: native })
    run.start()
    return () => run.stop()
  }, [reduced])
  return <Animated.View style={[{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }, style]}>{children}</Animated.View>
}
