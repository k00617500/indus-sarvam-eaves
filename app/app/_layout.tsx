import { Icon } from '../../src/design/Icon'
import { Slot, usePathname, useRouter, type Href } from 'expo-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Easing, Platform, Pressable, useWindowDimensions, View } from 'react-native'
import { useReducedMotion } from '../../src/motion/useReducedMotion'
import { useTheme } from '../../src/design/theme'
import { T, Wordmark, type IconName } from '../../src/design/ui'
import { useApp } from '../../src/state'

const NAV: [Href, string, IconName, string[]][] = [
  ['/app', 'Discover', 'compass', ['/app', '/app/listen', '/app/scan', '/app/explore']],
  ['/app/translate', 'Translate', 'repeat', ['/app/translate']],
  ['/app/learn', 'Learn', 'book-open', ['/app/learn', '/app/phrasebook']],
  ['/app/progress', 'Progress', 'bar-chart-2', ['/app/progress']],
  ['/app/settings', 'Profile', 'user', ['/app/settings']],
]

/** Each destination slides in from the side you are heading toward. */
function Page({ children, from }: { children: ReactNode; from: number }) {
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const run = Animated.timing(t, { toValue: 1, duration: reduced ? 0 : 340, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' })
    run.start()
    return () => run.stop()
  }, [reduced])
  return <Animated.View style={{ flex: 1, opacity: t, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [28 * from, 0] }) }] }}>{children}</Animated.View>
}

/** The highlight behind the current destination. It travels between them. */
function Marker({ index, wide, length }: { index: number; wide: boolean; length: number }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  const at = useRef(new Animated.Value(index)).current
  useEffect(() => {
    const run = Animated.spring(at, { toValue: index, useNativeDriver: false, bounciness: reduced ? 0 : 7, speed: reduced ? 100 : 14 })
    run.start()
    return () => run.stop()
  }, [index, reduced])
  const step = wide ? 60 : length / NAV.length
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', borderRadius: 14, backgroundColor: c.soft },
    wide ? { left: 0, right: 0, height: 56, top: Animated.multiply(at, step) } : { top: 4, height: 56, width: Math.max(0, step - 8), left: Animated.add(Animated.multiply(at, step), 4) }]} />
}

export default function Shell() {
  const c = useTheme()
  const router = useRouter()
  const path = usePathname().replace(/\/$/, '')
  const wide = useWindowDimensions().width >= 900
  const { storageError } = useApp()
  const index = Math.max(0, NAV.findIndex(n => n[3].includes(path)))
  const [width, setWidth] = useState(0)
  const before = useRef({ index, from: 1 })
  if (before.current.index !== index) before.current = { index, from: index > before.current.index ? 1 : -1 }
  const items = NAV.map(([href, label, icon, paths]) => {
    const on = paths.includes(path)
    return <Pressable key={label} accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: on }} aria-current={on ? 'page' : undefined} onPress={() => router.navigate(href)}
      style={{ flex: wide ? undefined : 1, minHeight: 56, flexDirection: wide ? 'row' : 'column', alignItems: 'center', justifyContent: wide ? 'flex-start' : 'center', gap: wide ? 12 : 2, paddingHorizontal: wide ? 14 : 0, borderRadius: 14, marginBottom: wide ? 4 : 0 }}>
      <Icon name={icon} size={20} color={on ? c.bg : c.muted} />
      <T kind="label" color={on ? c.bg : c.muted} style={wide ? { fontSize: 15 } : { fontSize: 11 }}>{label}</T>
    </Pressable>
  })
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
      {wide && <View style={{ width: 232, padding: 18, gap: 4, borderRightWidth: 1, borderColor: c.line }}>
        <Pressable accessibilityRole="link" accessibilityLabel="Eaves home page" onPress={() => router.navigate('/')} style={{ padding: 12, marginBottom: 12 }}><Wordmark /></Pressable>
        <View><Marker index={index} wide length={0} />{items}</View>
      </View>}
      <View style={{ flex: 1 }}>
        {storageError ? <T kind="small" color={c.danger} center>{storageError}</T> : null}
        <Page key={path} from={before.current.from}><Slot /></Page>
      </View>
      {!wide && <View style={{ borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 4 }}>
        <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', paddingVertical: 4 }}>
          {width > 0 && <Marker index={index} wide={false} length={width} />}{items}
        </View>
      </View>}
    </View>)
}
