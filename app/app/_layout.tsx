import { Flag } from '../../src/design/Flag'
import { ProfileMenu } from '../../src/features/ProfileMenu'
import { useUI } from '../../src/design/locale'
import { Slot, usePathname, useRouter, type Href } from 'expo-router'
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Animated, Easing, Platform, Pressable, ScrollView, TextInput, View } from 'react-native'
import { PHRASES } from '../../src/content/phrases'
import { LANGUAGES } from '../../src/core/places'
import { Glyph, type Icon } from '../../src/design/Glyph'
import { GROUPS, groupOf, toggleMenu } from '../../src/design/menu'
import { sans, useTheme } from '../../src/design/theme'
import { AssistantButton } from '../../src/features/AssistantButton'
import { Mark, T, useLayout } from '../../src/design/ui'
import { PlayerBar } from '../../src/features/Player'
import { Avatar } from '../../src/features/Avatar'
import { useReducedMotion } from '../../src/motion/useReducedMotion'
import { demoAccount, leaveDemo } from '../../src/platform/account'
import { useApp } from '../../src/state'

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

/** The highlight behind the current group. It travels between them. */
function Marker({ index, wide, step }: { index: number; wide: boolean; step: number }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  const at = useRef(new Animated.Value(index)).current
  useEffect(() => {
    if (reduced) { at.setValue(index); return }
    const run = Animated.spring(at, { toValue: index, useNativeDriver: false, bounciness: 4, speed: 16 })
    run.start()
    return () => run.stop()
  }, [index, reduced])
  const go = Animated.multiply(at, step)
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', borderRadius: 16, backgroundColor: c.soft },
    wide ? { left: 6, right: 6, height: step - 4, top: go } : { top: 4, height: 56, width: Math.max(0, step - 8), left: Animated.add(go, 4) }]} />
}

function Line({ icon, label, on, onPress }: { icon: Icon; label: string; on?: boolean; onPress: () => void }) {
  const c = useTheme()
  return <Pressable accessibilityRole="link" accessibilityLabel={useUI()(label)} accessibilityState={{ selected: on }} aria-current={on ? 'page' : undefined} onPress={onPress}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 46, paddingHorizontal: 12, borderRadius: 23, backgroundColor: on ? c.soft : 'transparent' }}>
    <Glyph name={icon} size={18} color={c.ink} /><T style={{ flex: 1 }}>{label}</T>
  </Pressable>
}

/** The pages of one group, with a search over every page and phrase. */
function Pages({ path }: { path: string }) {
  const c = useTheme()
  const app = useApp()
  const router = useRouter()
  const tr = useUI()
  const group = groupOf(path)
  const [query, setQuery] = useState('')
  const box = useRef<ComponentRef<typeof TextInput>>(null)
  useEffect(() => {
    if (Platform.OS !== 'web') return
    const on = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.current?.focus() } }
    document.addEventListener('keydown', on)
    return () => document.removeEventListener('keydown', on)
  }, [])
  const q = query.trim().toLowerCase()
  const go = (href: Href) => { setQuery(''); router.navigate(href) }
  const found = q ? [
    ...GROUPS.flatMap(g => g.places).filter(p => tr(p.label).toLowerCase().includes(q)).map(p => ({ key: p.path, icon: p.icon, label: p.label, href: p.path as Href })),
    ...PHRASES.filter(p => p.en.toLowerCase().includes(q)).slice(0, 6).map(p => ({ key: p.id, icon: 'message-square' as Icon, label: p.en, href: { pathname: '/app/learn', params: { scene: p.scene } } as Href })),
  ] : []
  return <View style={{ width: 244, backgroundColor: c.panel, borderRadius: 24, padding: 14, gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 10 }}>
      <T kind="heading" style={{ fontSize: 28, lineHeight: 36 }}>{group.name}</T>
      <Pressable accessibilityRole="button" accessibilityLabel="Hide the page list" onPress={toggleMenu} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Glyph name="sidebar" size={18} color={c.ink} /></Pressable>
    </View>
    <View style={{ alignSelf: 'flex-start', marginLeft: 10, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, backgroundColor: c.soft, flexDirection:'row',alignItems:'center',gap:6 }} >{app.data.profile.target && <Flag code={app.lang}/>}<T kind="label">{app.data.profile.target ? LANGUAGES[app.lang] : 'No language yet'}</T></View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 12, minHeight: 46 }}>
      <Glyph name="search" size={18} color={c.muted} />
      <TextInput ref={box} accessibilityLabel="Search pages and phrases" value={query} onChangeText={setQuery} onSubmitEditing={() => { if (found[0]) go(found[0].href) }} placeholder="Search" placeholderTextColor={c.muted} autoCorrect={false}
        style={{ flex: 1, minWidth: 0, minHeight: 44, borderRadius: 10, fontSize: 16, fontFamily: sans, color: c.ink }} />
      {!q && Platform.OS === 'web' && <T kind="small">Ctrl K</T>}
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 4 }}>
      {q ? found.length ? found.map(f => <Line key={f.key} icon={f.icon} label={f.label} onPress={() => go(f.href)} />) : <T kind="small" style={{ padding: 12 }}>Nothing matches.</T>
        : group.places.map(p => <Line key={p.path} icon={p.icon} label={p.label} on={p.path === path} onPress={() => go(p.path as Href)} />)}
    </ScrollView>
  </View>
}

export default function Shell() {
  const c = useTheme()
  const router = useRouter()
  const path = usePathname().replace(/\/$/, '')
  const { side, full, height, roomy } = useLayout()
  const app = useApp()
  const index = GROUPS.indexOf(groupOf(path))
  const [width, setWidth] = useState(0)
  const before = useRef({ index, from: 1 })
  if (before.current.index !== index) before.current = { index, from: index > before.current.index ? 1 : -1 }
  const step = side ? Math.min(60, Math.floor((height - 90) / GROUPS.length)) : width / GROUPS.length
  const items = GROUPS.map((g, i) => {
    const on = i === index
    return <Pressable key={g.name} accessibilityRole="link" accessibilityLabel={g.name} accessibilityState={{ selected: on }} aria-current={on ? 'page' : undefined} onPress={() => router.navigate(g.places[0]!.path as Href)}
      style={side ? { height: step, alignItems: 'center', justifyContent: 'center', paddingBottom: 4 } : { flex: 1, minWidth: 0, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <Glyph name={g.icon} size={22} color={on ? c.accent : c.muted} />
      {!side && <T kind="label" color={on ? c.ink : c.muted} style={{ fontSize: Math.max(9.5, Math.min(11, step / 5.2)), lineHeight: 15 }}>{g.name}</T>}
    </Pressable>
  })
  const { avatar, animal, handle, name } = app.data.profile
  return (
    <View style={{ flex: 1, flexDirection: side ? 'row' : 'column', gap: side ? 12 : 0, padding: side ? 12 : 0, backgroundColor: side ? c.page : c.bg }}>
      {side && <View style={{ width: 68, backgroundColor: c.panel, borderRadius: 24, paddingVertical: 10, justifyContent: 'space-between', alignItems: 'stretch' }}>
        <View>
          <Pressable accessibilityRole="link" accessibilityLabel="Eaves home page" onPress={() => router.navigate('/')} style={{ alignItems: 'center', justifyContent: 'center', height: 48, marginBottom: roomy ? 14 : 0 }}><Mark size={30} /></Pressable>
          <View><Marker index={index} wide step={step} />{items}</View>
        </View>
        {roomy && <View style={{ alignItems: 'center', gap: 8 }}>
          {!full && <Pressable accessibilityRole="button" accessibilityLabel="Show the page list" onPress={toggleMenu} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Glyph name="sidebar" size={18} color={c.muted} /></Pressable>}
          <ProfileMenu><Avatar uri={avatar} animal={animal} name={handle || name || 'You'} size={42} /></ProfileMenu>
        </View>}
      </View>}
      {full && <Pages path={path} />}
      <View style={{ flex: 1, minWidth: 0, overflow: 'hidden', borderRadius: side ? 24 : 0, backgroundColor: side ? c.panel : c.bg }}>
        {demoAccount() && <Pressable accessibilityRole="button" accessibilityLabel="Leave the demo account" onPress={leaveDemo} style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: c.tint }}>
          <T kind="small" center style={{ flexShrink: 1 }}>{side ? 'Demo account. Sample progress and people, and nothing in its community is sent.' : 'Demo account'}</T><T kind="label" color={c.accent}>Leave</T></Pressable>}
        {app.storageError ? <T kind="small" color={c.danger} center>{app.storageError}</T> : null}
        {/* The assistant floats over the page, never over the player. */}
        <View style={{ flex: 1, minHeight: 0 }}>
          <Page key={path} from={before.current.from}><Slot /></Page>
          {/* In a chat it would cover the send button. */}
          {path !== '/app/assistant' && !((path === '/app/friends' || path === '/app/rooms') && !side) && <AssistantButton />}
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 20 }}><PlayerBar /></View>
        </View>
      </View>
      {!side && <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, paddingVertical: 4 }}>
        {width > 0 && <Marker index={index} wide={false} step={step} />}{items}
      </View>}
    </View>)
}
