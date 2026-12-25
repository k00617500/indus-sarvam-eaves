import { useEffect, useRef } from 'react'
import { Animated } from 'react-native'
import { Glyph } from '../design/Glyph'
import { useReducedMotion } from './useReducedMotion'

/** A plus that turns into a cross while its section is open. */
export function Cross({ open, color, size = 26 }: { open: boolean; color: string; size?: number }) {
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(open ? 1 : 0)).current
  useEffect(() => {
    if (reduced) { t.setValue(open ? 1 : 0); return }
    const run = Animated.spring(t, { toValue: open ? 1 : 0, useNativeDriver: false, bounciness: 9, speed: 14 })
    run.start()
    return () => run.stop()
  }, [open, reduced])
  return <Animated.View style={{ transform: [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }] }}><Glyph name="plus" size={size} color={color} /></Animated.View>
}
