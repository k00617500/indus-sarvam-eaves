import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing, Platform, type View, type StyleProp, type ViewStyle } from 'react-native'
import { useReducedMotion } from './useReducedMotion'

const native = Platform.OS !== 'web'

/** Content rises into place. `index` staggers neighbours. */
export function Reveal({ children, index = 0, style }: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  const ref = useRef<View>(null)
  useEffect(() => {
    const run = Animated.timing(t, { toValue: 1, duration: reduced ? 0 : 460, delay: reduced ? 0 : Math.min(index, 8) * 70, easing: Easing.out(Easing.cubic), useNativeDriver: native })
    // On the web, content further down waits until it is scrolled to.
    const el = ref.current as unknown as Element | null
    if (native || reduced || typeof IntersectionObserver === 'undefined' || !el) { run.start(); return () => run.stop() }
    const seen = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { seen.disconnect(); run.start() } })
    seen.observe(el)
    // Never leave content hidden if the observer stays silent.
    const anyway = setTimeout(() => { seen.disconnect(); run.start() }, 2500)
    return () => { clearTimeout(anyway); seen.disconnect(); run.stop() }
  }, [reduced])
  return <Animated.View ref={ref as never} style={[{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }, style]}>{children}</Animated.View>
}
