import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing } from 'react-native'
import { useReducedMotion } from './useReducedMotion'

/** A quick turn each time the card is flipped. */
export function Turn({ flipped, children }: { flipped: boolean; children: ReactNode }) {
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(1)).current
  useEffect(() => {
    t.setValue(reduced ? 1 : 0)
    const run = Animated.timing(t, { toValue: 1, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: false })
    run.start()
    return () => run.stop()
  }, [flipped, reduced])
  return <Animated.View style={{ transform: [{ perspective: 900 }, { rotateY: t.interpolate({ inputRange: [0, 1], outputRange: ['70deg', '0deg'] }) }] }}>{children}</Animated.View>
}
