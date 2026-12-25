import { Children, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import { Reveal } from '../motion/Reveal'
import { fx } from '../motion/fx'
import { useReducedMotion } from '../motion/useReducedMotion'
import { ThemeToggle } from '../features/ThemeToggle'
import { Animated, Easing, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native'
import { display, medium, sans, serif, useTheme } from './theme'

export type { IconName }
const kinds = {
  hero: [52, 54, serif], title: [40, 43, serif], heading: [24, 29, serif], script: [30, 44, sans],
  body: [16, 25, sans], strong: [16, 24, medium], small: [14, 21, sans], label: [13, 18, medium], eyebrow: [12, 17, sans],
} as const
const tracking: Partial<Record<keyof typeof kinds, number>> = { hero: -1.4, title: -0.9, heading: -0.3, eyebrow: 2.3 }

export function T({ children, kind = 'body', color, style, center }: { children: ReactNode; kind?: keyof typeof kinds; color?: string; style?: StyleProp<TextStyle>; center?: boolean }) {
  const c = useTheme()
  const grow = useWindowDimensions().width >= 1280 && (kind === 'body' || kind === 'small' || kind === 'strong' || kind === 'label') ? 1.1 : 1
  const [baseSize, baseLine, fontFamily] = kinds[kind]
  const fontSize = baseSize * grow, lineHeight = baseLine * grow
  return <Text accessibilityRole={kind === 'hero' || kind === 'title' ? 'header' : undefined}
    style={[{ fontSize, lineHeight, fontFamily, letterSpacing: tracking[kind], color: color ?? (kind === 'small' ? c.muted : kind === 'eyebrow' ? c.accent : c.ink) },
      kind === 'eyebrow' && { textTransform: 'uppercase' }, center && { textAlign: 'center' }, style]}>{children}</Text>
}

export const Mark = ({ size = 24, color }: { size?: number; color?: string }) => {
  const c = useTheme()
  // Five pixels in the shape of an ear catching a sound: a small piece of the mosaic.
  const lit = [1, 1, 0, 1, 0, 2, 1, 1, 0]
  return <View accessible={false} style={{ width: size, height: size, flexDirection: 'row', flexWrap: 'wrap' }}>
    {lit.map((on, i) => <View key={i} style={{ width: size / 3, height: size / 3, padding: size / 24 }}>
      {on ? <View style={{ flex: 1, borderRadius: size / 16, backgroundColor: on === 2 ? c.accent : color ?? c.ink }} /> : null}
    </View>)}
  </View>
}
export const Wordmark = ({ color }: { color?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Mark color={color} /><T kind="heading" color={color} style={{ fontSize: 26, fontFamily: serif }}>eaves.</T></View>)

export function Button({ label, onPress, icon, kind = 'quiet', disabled, selected, style }: {
  label: string; onPress: () => void; icon?: IconName; kind?: 'primary' | 'quiet' | 'plain' | 'danger'; disabled?: boolean; selected?: boolean; style?: StyleProp<ViewStyle>
}) {
  const c = useTheme()
  const bg = selected || kind === 'primary' ? c.ink : kind === 'quiet' ? c.soft : 'transparent'
  const fg = selected || kind === 'primary' ? c.bg : kind === 'danger' ? c.danger : c.ink
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected }} aria-pressed={selected} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 48, maxWidth: '100%', paddingHorizontal: 18, paddingVertical: 8, borderRadius: 24, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.75 : 1, transform: Platform.OS === 'web' ? undefined : [{ scale: pressed ? 0.96 : 1 }], borderWidth: kind === 'danger' ? 1 : 0, borderColor: c.danger }, style]}>
      {icon && <Icon name={icon} size={18} color={fg} />}
      <Text style={{ flexShrink: 1, fontFamily: medium, fontSize: 15, color: fg }}>{label}</Text>
    </Pressable>)
}

export function IconButton({ icon, label, onPress, active }: { icon: IconName; label: string; onPress: () => void; active?: boolean }) {
  const c = useTheme()
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.ink : c.soft }}>
    <Icon name={icon} size={20} color={active ? c.bg : c.ink} />
  </Pressable>
}

/** A card lit from its edges, as in the references. Text on it is always light. */
/** The one dark panel on a page, for the thing you came to do. */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return <View {...fx('card')} style={[{ borderRadius: 24, backgroundColor: c.stage, borderWidth: 1, borderColor: c.line, padding: 28, gap: 8 }, style]}>{children}</View>
}
export const Card = ({ children, tone, style }: { children: ReactNode; tone?: 'soft'; style?: StyleProp<ViewStyle> }) => {
  const c = useTheme()
  return <View {...fx('card')} style={[{ backgroundColor: tone === 'soft' ? c.soft : c.card, borderRadius: 24, padding: 24, gap: 10, borderWidth: 1, borderColor: tone === 'soft' ? 'transparent' : c.line }, style]}>{children}</View>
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
    <Icon name={checked ? 'check-square' : 'square'} size={20} color={color ?? c.ink} />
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

/** One scrollable line of choices on a phone, a wrapped row on a wide screen. */
export function Chips({ children }: { children: ReactNode }) {
  const wide = useWindowDimensions().width >= 900
  if (wide) return <Row>{children}</Row>
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} {...fx('chips')} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 2, gap: 8 }}>{children}</ScrollView>
}

/** The header surface used across the app: translucent, blurred, one hairline. */
export function Glass({ children }: { children: ReactNode }) {
  const c = useTheme()
  return <View {...fx('glass')} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 64, zIndex: 2, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, backgroundColor: c.bg + 'B8', borderBottomWidth: 1, borderColor: c.line }}>{children}</View>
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
  const { width: screen, height: tall } = useWindowDimensions()
  // A phone held sideways gets the compact title.
  const big = screen >= 900 && tall > 500
  const scrolled = useRef(new Animated.Value(0)).current
  const [size, setSize] = useState({ view: 0, content: 0 })
  const room = Math.max(1, size.content - size.view)
  return (
    <View style={{ flex: 1 }}>
      {/* Frosted bar that stays put; the small title fades in once the large one has scrolled away. */}
      <Glass>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Animated.View style={{ opacity: scrolled.interpolate({ inputRange: [40, 96], outputRange: [0, 1], extrapolate: 'clamp' }) }}><T kind="strong">{title}</T></Animated.View>
        </View>
        <ThemeToggle />
      </Glass>
      {size.content > size.view + 80 && <View pointerEvents="none" style={{ position: 'absolute', top: 64, left: 0, right: 0, height: 2, zIndex: 3, overflow: 'hidden' }}>
        <Animated.View style={{ height: 2, width: '100%', backgroundColor: c.accent, transform: [{ translateX: scrolled.interpolate({ inputRange: [0, room], outputRange: [-screen, 0], extrapolate: 'clamp' }) }] }} />
      </View>}
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16}
        onScroll={e => scrolled.setValue(e.nativeEvent.contentOffset.y)}
        onLayout={e => { const view = e.nativeEvent.layout.height; setSize(s => ({ ...s, view })) }}
        onContentSizeChange={(_, content) => setSize(s => ({ ...s, content }))}
        contentContainerStyle={{ padding: big ? 40 : 20, paddingTop: 88, paddingBottom: 64, width: '100%', maxWidth: width + (big ? 40 : 0), alignSelf: 'center', gap: 16 }}>
        <Reveal><View style={{ gap: 12, marginBottom: big ? 28 : 12, paddingBottom: big ? 24 : 16, borderBottomWidth: 1, borderColor: c.line }}>
          {eyebrow ? <T kind="eyebrow" color={c.muted}>{eyebrow}</T> : null}
          <T kind="title" style={big ? { fontSize: 64, lineHeight: 66, letterSpacing: -1.8 } : undefined}>{title}</T>
          {lead ? <T color={c.muted} style={{ fontSize: big ? 18 : 16, lineHeight: big ? 27 : 24, marginTop: -4 }}>{lead}</T> : null}
        </View></Reveal>
        {Children.map(children, (child, i) => (child ? <Reveal index={i + 1} style={{ gap: 16 }}>{child}</Reveal> : null))}
      </ScrollView>
    </View>)
}
