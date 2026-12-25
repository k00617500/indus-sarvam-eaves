import Feather from '@expo/vector-icons/Feather'
import { Slot, usePathname, useRouter, type Href } from 'expo-router'
import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing, Platform, Pressable, useWindowDimensions, View } from 'react-native'
import { useReducedMotion } from '../../src/motion/useReducedMotion'
import { useTheme } from '../../src/design/theme'
import { T, Wordmark, type Icon } from '../../src/design/ui'
import { useApp } from '../../src/state'

const NAV: [Href, string, Icon, string[]][] = [
  ['/app', 'Discover', 'compass', ['/app', '/app/listen', '/app/scan', '/app/explore']],
  ['/app/translate', 'Translate', 'repeat', ['/app/translate']],
  ['/app/learn', 'Learn', 'book-open', ['/app/learn', '/app/phrasebook']],
  ['/app/progress', 'Progress', 'bar-chart-2', ['/app/progress']],
  ['/app/settings', 'Profile', 'user', ['/app/settings']],
]

/** Each destination fades and slides in as you move between pages. */
function Page({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const run = Animated.timing(t, { toValue: 1, duration: reduced ? 0 : 320, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' })
    run.start()
    return () => run.stop()
  }, [reduced])
  return <Animated.View style={{ flex: 1, opacity: t, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>
}

export default function Shell() {
  const c = useTheme()
  const router = useRouter()
  const path = usePathname().replace(/\/$/, '')
  const wide = useWindowDimensions().width >= 900
  const { storageError } = useApp()
  const items = NAV.map(([href, label, icon, paths]) => {
    const on = paths.includes(path)
    return <Pressable key={label} accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: on }} aria-current={on ? 'page' : undefined} onPress={() => router.navigate(href)}
      style={{ flex: wide ? undefined : 1, minHeight: 56, flexDirection: wide ? 'row' : 'column', alignItems: 'center', justifyContent: wide ? 'flex-start' : 'center', gap: wide ? 12 : 2, paddingHorizontal: wide ? 14 : 0, borderRadius: 18, backgroundColor: on && wide ? c.soft : 'transparent' }}>
      <Feather name={icon} size={20} color={on ? c.accent : c.muted} />
      <T kind="label" color={on ? c.ink : c.muted} style={wide ? { fontSize: 15 } : { fontSize: 12 }}>{label}</T>
    </Pressable>
  })
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
      {wide && <View style={{ width: 220, padding: 16, gap: 4, borderRightWidth: 1, borderColor: c.line }}>
        <Pressable accessibilityRole="link" accessibilityLabel="Eaves home page" onPress={() => router.navigate('/')} style={{ padding: 12, marginBottom: 12 }}><Wordmark /></Pressable>
        {items}
      </View>}
      <View style={{ flex: 1 }}>
        {storageError ? <T kind="small" color={c.danger} center>{storageError}</T> : null}
        <Page key={path}><Slot /></Page>
      </View>
      {!wide && <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, paddingVertical: 4 }}>{items}</View>}
    </View>)
}
