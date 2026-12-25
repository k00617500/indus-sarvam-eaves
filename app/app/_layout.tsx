import { Glyph } from '../../src/design/Glyph'
import { Slot, usePathname, useRouter, type Href } from 'expo-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Easing, Platform, Pressable, ScrollView, View } from 'react-native'
import { useReducedMotion } from '../../src/motion/useReducedMotion'
import { useTheme } from '../../src/design/theme'
import { Mark, T, useLayout, Wordmark, type Icon } from '../../src/design/ui'
import { useApp } from '../../src/state'

const NAV: [Href, string, Icon, string[]][] = [
  ['/app', 'Discover', 'compass', ['/app', '/app/explore']],
  ['/app/translate', 'Translate', 'repeat', ['/app/translate']],
  ['/app/listen', 'Listen', 'mic', ['/app/listen']],
  ['/app/scan', 'Scan', 'camera', ['/app/scan']],
  ['/app/learn', 'Learn', 'book-open', ['/app/learn', '/app/phrasebook']],
  ['/app/progress', 'Progress', 'bar-chart-2', ['/app/progress']],
  ['/app/maps', 'Maps', 'map', ['/app/maps']],
  ['/app/community', 'Community', 'message-circle', ['/app/community']],
  ['/app/journal', 'Journal', 'edit-3', ['/app/journal']],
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
function Marker({ index, wide, length, row }: { index: number; wide: boolean; length: number; row: number }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  const at = useRef(new Animated.Value(index)).current
  useEffect(() => {
    if (reduced) { at.setValue(index); return }
    const run = Animated.spring(at, { toValue: index, useNativeDriver: false, bounciness: 5, speed: 16 })
    run.start()
    return () => run.stop()
  }, [index, reduced])
  const step = wide ? row + 4 : length / 5
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', borderRadius: 10, backgroundColor: c.tint },
    wide ? { left: 0, right: 0, height: row, top: Animated.multiply(at, step) } : { top: 4, height: 56, width: Math.max(0, step - 8), left: Animated.add(Animated.multiply(at, step), 4) }]} />
}

export default function Shell() {
  const c = useTheme()
  const router = useRouter()
  const path = usePathname().replace(/\/$/, '')
  const { side: wide, nav, height } = useLayout()
  const rail = wide && nav < 200
  const row = Math.max(46, Math.min(54, Math.floor((height - 108) / NAV.length) - 4))
  const [menu, setMenu] = useState(false)
  const compact = [NAV[0]!, NAV[1]!, NAV[4]!, NAV[5]!, ['/app', 'More','more-horizontal',NAV.filter((_,i)=>![0,1,4,5].includes(i)).flatMap(n=>n[3])] as typeof NAV[number]]
  const destinations = wide ? NAV : compact
  const { storageError } = useApp()
  const index = Math.max(0, destinations.findIndex(n => n[3].includes(path)))
  const [width, setWidth] = useState(0)
  const before = useRef({ index, from: 1 })
  if (before.current.index !== index) before.current = { index, from: index > before.current.index ? 1 : -1 }
  const items = destinations.map(([href, label, icon, paths]) => {
    const on = paths.includes(path)
    return <Pressable key={label} accessibilityRole={label==='More' ? 'button' : 'link'} accessibilityLabel={label} accessibilityState={{ selected: on }} aria-current={on ? 'page' : undefined} onPress={() => {if(label==='More')setMenu(!menu);else{setMenu(false);router.navigate(href)}}}
      style={{ flex: wide ? undefined : 1, height: wide ? row : undefined, minHeight: wide ? undefined : 56, flexDirection: wide && !rail ? 'row' : 'column', alignItems: 'center', justifyContent: wide && !rail ? 'flex-start' : 'center', gap: wide && !rail ? 12 : 2, paddingHorizontal: wide && !rail ? 14 : 0, borderRadius: 10, marginBottom: wide ? 4 : 0 }}>
      <Glyph name={icon} size={22} color={on ? c.accent : c.muted} />
      <T kind="label" color={on ? c.ink : c.muted} style={rail ? { fontSize: 11, lineHeight: 14 } : wide ? { fontSize: 15 } : { fontSize: 12 }}>{label}</T>
    </Pressable>
  })
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
      {wide && <View style={{ width: nav, padding: rail ? 6 : 16, gap: 4, backgroundColor:c.card, margin:8, borderRadius:16, borderWidth:1, borderColor:c.line }}>
        <Pressable accessibilityRole="link" accessibilityLabel="Eaves home page" onPress={() => router.navigate('/')} style={{ padding: rail ? 4 : 12, marginBottom: rail ? 2 : 12, alignItems: rail ? 'center' : 'flex-start' }}>{rail ? <Mark size={28} /> : <Wordmark />}</Pressable>
        <ScrollView><View><Marker index={index} wide length={0} row={row} />{items}</View></ScrollView>
      </View>}
      <View style={{ flex: 1, overflow: 'hidden', marginVertical:wide?8:0, marginRight:wide?8:0, borderRadius:wide?16:0 }}>
        {storageError ? <T kind="small" color={c.danger} center>{storageError}</T> : null}
        <Page key={path} from={before.current.from}><Slot /></Page>
      </View>
      {!wide && menu && <ScrollView style={{maxHeight:height*.52,backgroundColor:c.card}}>
        {NAV.filter((_,i)=>![0,1,4,5].includes(i)).map(([href,label,icon])=><Pressable key={label} accessibilityRole="link" onPress={()=>{setMenu(false);router.navigate(href)}} style={{flexDirection:'row',padding:14,gap:12}}><Glyph name={icon} color={c.accent}/><T>{label}</T></Pressable>)}
      </ScrollView>}
      {!wide && <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, paddingVertical: 4 }}>
        {width > 0 && <Marker index={index} wide={false} length={width} row={row} />}{items}
      </View>}
    </View>)
}
