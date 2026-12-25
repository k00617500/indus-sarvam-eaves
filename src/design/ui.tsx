import Feather from '@expo/vector-icons/Feather'
import { Children, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Reveal } from '../motion/Reveal'
import { Rule } from '../motion/Rule'
import { fx } from '../motion/fx'
import { useReducedMotion } from '../motion/useReducedMotion'
import { ThemeToggle } from '../features/ThemeToggle'
import { Animated, Easing, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { display, GLOWS, medium, sans, serif, useTheme, type Glow } from './theme'

export type Icon = ComponentProps<typeof Feather>['name']
const kinds = {
  hero: [52, 54, serif], title: [40, 43, serif], heading: [24, 29, serif], script: [30, 44, sans],
  body: [16, 25, sans], strong: [16, 24, medium], small: [14, 21, sans], label: [13, 18, medium], eyebrow: [12, 17, sans],
} as const
const tracking: Partial<Record<keyof typeof kinds, number>> = { hero: -1.4, title: -0.9, heading: -0.3, eyebrow: 2.3 }

export function T({ children, kind = 'body', color, style, center }: { children: ReactNode; kind?: keyof typeof kinds; color?: string; style?: StyleProp<TextStyle>; center?: boolean }) {
  const c = useTheme()
  const [fontSize, lineHeight, fontFamily] = kinds[kind]
  return <Text accessibilityRole={kind === 'hero' || kind === 'title' ? 'header' : undefined}
    style={[{ fontSize, lineHeight, fontFamily, letterSpacing: tracking[kind], color: color ?? (kind === 'small' ? c.muted : kind === 'eyebrow' ? c.accent : c.ink) },
      kind === 'eyebrow' && { textTransform: 'uppercase' }, center && { textAlign: 'center' }, style]}>{children}</Text>
}

export const Mark = ({ size = 24, color }: { size?: number; color?: string }) => {
  const c = useTheme()
  // Three rising bars and a falling one: a sound, caught.
  return <View accessible={false} style={{ flexDirection: 'row', alignItems: 'center', gap: size / 12, height: size }}>
    {[0.35, 0.65, 1, 0.5].map((h, i) => <View key={i} style={{ width: size / 7, height: size * h, borderRadius: size, backgroundColor: color ?? (i === 2 ? c.accent : c.ink) }} />)}
  </View>
}
export const Wordmark = ({ color }: { color?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Mark color={color} /><T kind="heading" color={color} style={{ fontSize: 26, fontFamily: serif }}>eaves.</T></View>)

export function Button({ label, onPress, icon, kind = 'quiet', disabled, selected, style }: {
  label: string; onPress: () => void; icon?: Icon; kind?: 'primary' | 'quiet' | 'plain' | 'danger'; disabled?: boolean; selected?: boolean; style?: StyleProp<ViewStyle>
}) {
  const c = useTheme()
  const bg = selected || kind === 'primary' ? c.ink : kind === 'quiet' ? c.soft : 'transparent'
  const fg = selected || kind === 'primary' ? c.bg : kind === 'danger' ? c.danger : c.ink
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected }} aria-pressed={selected} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 48, maxWidth: '100%', paddingHorizontal: 18, paddingVertical: 8, borderRadius: 24, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.75 : 1, transform: Platform.OS === 'web' ? undefined : [{ scale: pressed ? 0.96 : 1 }], borderWidth: kind === 'danger' ? 1 : 0, borderColor: c.danger }, style]}>
      {icon && <Feather name={icon} size={18} color={fg} />}
      <Text style={{ flexShrink: 1, fontFamily: medium, fontSize: 15, color: fg }}>{label}</Text>
    </Pressable>)
}

export function IconButton({ icon, label, onPress, active }: { icon: Icon; label: string; onPress: () => void; active?: boolean }) {
  const c = useTheme()
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.ink : c.soft }}>
    <Feather name={icon} size={20} color={active ? c.bg : c.ink} />
  </Pressable>
}

/** A card lit from its edges, as in the references. Text on it is always light. */
export function GlowCard({ children, glow, style }: { children: ReactNode; glow: Glow; style?: StyleProp<ViewStyle> }) {
  const [edge, core] = GLOWS[glow]
  const fill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const
  return <View {...fx('glow')} style={[{ borderRadius: 28, overflow: 'hidden', backgroundColor: core }, style]}>
    <LinearGradient pointerEvents="none" colors={[edge, core, core, edge]} locations={[0, 0.36, 0.72, 1]} style={fill} />
    <LinearGradient pointerEvents="none" colors={[`${edge}B0`, `${edge}00`, `${edge}00`, `${edge}B0`]} locations={[0, 0.18, 0.82, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={fill} />
    <View style={{ padding: 22, gap: 8, flexGrow: 1 }}>{children}</View>
  </View>
}
export const Card = ({ children, tone, style }: { children: ReactNode; tone?: 'soft'; style?: StyleProp<ViewStyle> }) => {
  const c = useTheme()
  return <View {...fx('card')} style={[{ backgroundColor: tone === 'soft' ? c.soft : c.card, borderRadius: 22, padding: 22, gap: 10, borderWidth: tone === 'soft' ? 0 : 1, borderColor: c.line }, style]}>{children}</View>
}
export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }, style]}>{children}</View>)

export function Note({ text, bad }: { text?: string; bad?: boolean }) {
  const c = useTheme()
  return text ? <View accessibilityLiveRegion="polite"><T kind="small" color={bad ? c.danger : c.muted}>{text}</T></View> : null
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = useTheme()
  return <View style={{ gap: 6 }}>
    <T kind="label">{label}</T>
    <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} autoCorrect={false} {...props}
      style={[{ minHeight: 48, borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, fontFamily: sans, color: c.ink, backgroundColor: c.card }, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, props.style]} />
  </View>
}

export function Check({ label, checked, onPress, color }: { label: string; checked: boolean; onPress: () => void; color?: string }) {
  const c = useTheme()
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} aria-checked={checked} onPress={onPress} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44 }}>
    <Feather name={checked ? 'check-square' : 'square'} size={20} color={color ?? c.ink} />
    <T kind="small" color={color ?? c.ink} style={{ flexShrink: 1 }}>{label}</T>
  </Pressable>
}

export function Bar({ value, label }: { value: number; label: string }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  const pct = Math.round(value * 100)
  const grow = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const run = Animated.timing(grow, { toValue: pct, duration: reduced ? 0 : 900, easing: Easing.out(Easing.cubic), useNativeDriver: false })
    run.start()
    return () => run.stop()
  }, [pct, reduced])
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: pct }} aria-valuenow={pct}
    style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden', flexGrow: 1, minWidth: 60 }}>
    <Animated.View style={{ width: grow.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), height: 6, backgroundColor: c.accent }} />
  </View>
}

/** Side by side on a wide screen, stacked on a narrow one. */
export function Columns({ children, side }: { children: ReactNode; side: ReactNode }) {
  const wide = useWindowDimensions().width >= 1120
  return <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 28 : 16, alignItems: wide ? 'flex-start' : 'stretch' }}>
    <View style={{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }}>{children}</View>
    <View style={{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }}>{side}</View>
  </View>
}

export function Screen({ children, title, eyebrow, lead, width = 720 }: { children: ReactNode; title: string; eyebrow?: string; lead?: string; width?: number }) {
  const c = useTheme()
  const screen = useWindowDimensions().width
  const big = screen >= 900
  const scrolled = useRef(new Animated.Value(0)).current
  const [size, setSize] = useState({ view: 0, content: 0 })
  const room = Math.max(1, size.content - size.view)
  return (
    <View style={{ flex: 1 }}>
      {/* How far down a long page you are. */}
      {size.content > size.view + 80 && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, zIndex: 2, overflow: 'hidden' }}>
        <Animated.View style={{ height: 2, width: '100%', backgroundColor: c.accent, transform: [{ translateX: scrolled.interpolate({ inputRange: [0, room], outputRange: [-screen, 0], extrapolate: 'clamp' }) }] }} />
      </View>}
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16}
        onScroll={e => scrolled.setValue(e.nativeEvent.contentOffset.y)}
        onLayout={e => { const view = e.nativeEvent.layout.height; setSize(s => ({ ...s, view })) }}
        onContentSizeChange={(_, content) => setSize(s => ({ ...s, content }))}
        contentContainerStyle={{ padding: big ? 40 : 20, paddingTop: big ? 44 : 28, paddingBottom: 64, width: '100%', maxWidth: width + (big ? 40 : 0), alignSelf: 'center', gap: 16 }}>
        <Reveal><View style={{ gap: 8, marginBottom: big ? 12 : 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
            <View style={{ flex: 1, gap: 8 }}>
              {eyebrow ? <T kind="eyebrow">{eyebrow}</T> : null}
              <T kind="title" style={big ? { fontSize: 54, lineHeight: 57, letterSpacing: -1.4 } : undefined}>{title}</T>
            </View>
            <ThemeToggle />
          </View>
          {lead ? <T kind="small" style={{ fontSize: big ? 18 : 16, lineHeight: big ? 27 : 24 }}>{lead}</T> : null}
          <Rule />
        </View></Reveal>
        {Children.map(children, (child, i) => (child ? <Reveal index={i + 1} style={{ gap: 16 }}>{child}</Reveal> : null))}
      </ScrollView>
    </View>)
}
