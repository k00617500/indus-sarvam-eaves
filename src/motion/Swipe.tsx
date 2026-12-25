import { Icon, type IconName } from '../design/Icon'
import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, PanResponder, Platform, View, type StyleProp, type ViewStyle } from 'react-native'
import { useTheme } from '../design/theme'
import { fx } from './fx'
import { useReducedMotion } from './useReducedMotion'

const native = Platform.OS !== 'web'
interface Side { label: string; icon: IconName; run: () => void }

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
  const settle = () => Animated.spring(x, { toValue: 0, useNativeDriver: native, bounciness: reduced ? 0 : 8 }).start()
  // On the web a drag that starts on a button would also click it, so that one click is swallowed.
  const dragged = useRef(false)
  const box = useRef<View>(null)
  useEffect(() => {
    const el = box.current as unknown as HTMLElement | null
    if (Platform.OS !== 'web' || !el) return
    const block = (e: Event) => { if (dragged.current) { e.stopPropagation(); e.preventDefault() } }
    el.addEventListener('click', block, true)
    return () => el.removeEventListener('click', block, true)
  }, [])
  const release = () => { setTimeout(() => { dragged.current = false }, 60); settle() }
  const pan = useRef(PanResponder.create({
    // Only a clearly sideways drag is taken, so scrolling up and down still works.
    onMoveShouldSetPanResponder: (e, g) => {
      const tag = (e.target as unknown as { tagName?: string }).tagName
      return tag !== 'INPUT' && tag !== 'TEXTAREA' && Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6
    },
    onPanResponderGrant: () => { dragged.current = true },
    onPanResponderMove: (_, g) => {
      const allowed = g.dx < 0 ? sides.current.left : sides.current.right
      x.setValue(allowed ? g.dx : g.dx / 6)
    },
    onPanResponderRelease: (_, g) => {
      const side = g.dx < 0 ? sides.current.left : sides.current.right
      if (side && Math.abs(g.dx) > 90) side.run()
      release()
    },
    onPanResponderTerminate: release,
  })).current
  const hint = (side: Side | undefined, at: 'left' | 'right') => side && (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, [at]: 12, justifyContent: 'center', opacity: x.interpolate({ inputRange: at === 'left' ? [0, 90] : [-90, 0], outputRange: at === 'left' ? [0, 1] : [1, 0], extrapolate: 'clamp' }) }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={side.icon} size={20} color={c.onAccent} />
      </View>
    </Animated.View>)
  return (
    <View ref={box as never} style={style}>
      {hint(right, 'left')}
      {hint(left, 'right')}
      <Animated.View {...pan.panHandlers} {...fx('swipe')} style={{ transform: [{ translateX: x }, { rotate: x.interpolate({ inputRange: [-300, 300], outputRange: reduced ? ['0deg', '0deg'] : ['-3deg', '3deg'] }) }] }}>
        {children}
      </Animated.View>
    </View>)
}
