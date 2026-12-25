import Feather from '@expo/vector-icons/Feather'
import { useRef, type ReactNode } from 'react'
import { Animated, PanResponder, Platform, View, type StyleProp, type ViewStyle } from 'react-native'
import { useTheme } from '../design/theme'
import { fx } from './fx'
import { useReducedMotion } from './useReducedMotion'

const native = Platform.OS !== 'web'
interface Side { label: string; icon: keyof typeof Feather.glyphMap; run: () => void }

/**
 * Drag sideways with a finger or mouse. Every swipe has a button that does the
 * same thing elsewhere on screen, so nothing depends on the gesture.
 */
export function Swipe({ children, left, right, style }: { children: ReactNode; left?: Side; right?: Side; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  const x = useRef(new Animated.Value(0)).current
  const sides = useRef({ left, right })
  sides.current = { left, right }
  const still = useRef(reduced)
  still.current = reduced
  const settle = () => still.current ? x.setValue(0) : Animated.spring(x, { toValue: 0, useNativeDriver: native, bounciness: 6 }).start()
  const pan = useRef(PanResponder.create({
    // Only a clearly sideways drag is taken, so scrolling up and down still works.
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
    onPanResponderMove: (_, g) => {
      const allowed = g.dx < 0 ? sides.current.left : sides.current.right
      x.setValue(allowed ? g.dx : g.dx / 6)
    },
    onPanResponderRelease: (_, g) => {
      const side = g.dx < 0 ? sides.current.left : sides.current.right
      if (side && Math.abs(g.dx) > 72 && Math.abs(g.dx) > Math.abs(g.dy)) side.run()
      settle()
    },
    onPanResponderTerminate: settle,
  })).current
  const hint = (side: Side | undefined, at: 'left' | 'right') => side && (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, [at]: 12, justifyContent: 'center', opacity: x.interpolate({ inputRange: at === 'left' ? [0, 90] : [-90, 0], outputRange: at === 'left' ? [0, 1] : [1, 0], extrapolate: 'clamp' }) }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name={side.icon} size={20} color={c.onAccent} />
      </View>
    </Animated.View>)
  return (
    <View style={style}>
      {hint(right, 'left')}
      {hint(left, 'right')}
      <Animated.View {...pan.panHandlers} {...fx('swipe')} style={{ transform: [{ translateX: x }, { rotate: x.interpolate({ inputRange: [-300, 300], outputRange: reduced ? ['0deg', '0deg'] : ['-3deg', '3deg'] }) }] }}>
        {children}
      </Animated.View>
    </View>)
}
