import Svg, { Path } from 'react-native-svg'
import mark from './mark.json'
import { Surface, type Tone } from './Surface'
import { Glyph, type Icon } from './Glyph'
import { GlassPage } from './GlassPage'
import { Children, useEffect, useRef, type ReactNode } from 'react'
import { fx } from '../motion/fx'
import { Reveal } from '../motion/Reveal'
import { useReducedMotion } from '../motion/useReducedMotion'
import { ThemeToggle } from '../features/ThemeToggle'
import { usePathname, useRouter } from 'expo-router'
import { Animated, Easing, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native'
import { display, semibold, sans, serif, useTheme } from './theme'

export type { Icon } from './Glyph'
const kinds = {
  hero: [52, 54, serif], title: [40, 43, serif], heading: [25, 30, display], script: [30, 44, sans],
  body: [16, 25, sans], strong: [16, 24, semibold], small: [14, 21, sans], label: [14, 20, semibold], eyebrow: [12, 18, semibold],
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
  return <Svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <Path d={mark.path} fill={color ?? (c.bg === '#000000' ? c.action : c.ink)} fillRule="evenodd" />
  </Svg>
}
export const Wordmark = ({ color }: { color?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Mark size={31} color={color} /><T kind="heading" color={color} style={{ fontSize: 30, lineHeight: 35, letterSpacing: -1, fontFamily: display }}>eaves.</T></View>)

export function Button({ label, onPress, icon, kind = 'quiet', disabled, selected, style }: {
  label: string; onPress: () => void; icon?: Icon; kind?: 'primary' | 'quiet' | 'plain' | 'danger'; disabled?: boolean; selected?: boolean; style?: StyleProp<ViewStyle>
}) {
  const c = useTheme()
  const bg = kind === 'primary' ? c.action : selected ? c.ink : kind === 'quiet' ? c.soft : 'transparent'
  const fg = kind === 'primary' ? '#12160A' : selected ? c.bg : kind === 'danger' ? c.danger : c.ink
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected }} aria-pressed={selected} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 48, maxWidth: '100%', paddingHorizontal: 18, paddingVertical: 8, borderRadius: 24, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.75 : 1, transform: Platform.OS === 'web' ? undefined : [{ scale: pressed ? 0.96 : 1 }], borderWidth: kind === 'danger' ? 1 : 0, borderColor: c.danger }, style]}>
      {icon && <Glyph name={icon} size={18} color={fg} />}
      <Text style={{ flexShrink: 1, fontFamily: semibold, fontSize: 15, color: fg }}>{label}</Text>
    </Pressable>)
}

export function IconButton({ icon, label, onPress, active }: { icon: Icon; label: string; onPress: () => void; active?: boolean }) {
  const c = useTheme()
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.ink : c.soft }}>
    <Glyph name={icon} size={20} color={active ? c.bg : c.ink} />
  </Pressable>
}

export const Card = ({ children, tone, style }: { children: ReactNode; tone?: Tone; style?: StyleProp<ViewStyle> }) => {
  const c = useTheme()
  return <View {...fx(tone && tone !== 'base' && tone !== 'soft' ? 'tilt' : 'card')} style={[{ backgroundColor: c.card, overflow: 'hidden', borderRadius: 30, padding: 22, gap: 10 }, style]}>
    <Surface tone={tone} />{children}
  </View>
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
      style={[{ minHeight: 48, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, fontFamily: sans, color: c.ink, backgroundColor: c.card }, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, props.style]} />
  </View>
}

export function Check({ label, checked, onPress, color }: { label: string; checked: boolean; onPress: () => void; color?: string }) {
  const c = useTheme()
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} aria-checked={checked} onPress={onPress} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44 }}>
    <Glyph name={checked ? 'check-square' : 'square'} size={20} color={color ?? c.ink} />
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

/** One rule for every screen, including foldables: decide by the room the page really has. */
export function useLayout() {
  const { width, height } = useWindowDimensions()
  const short = height < 500 && width > height
  /** The menu goes to the side on desktops, and on short sideways screens where a bottom bar eats the height. */
  const side = width >= 900 || (short && width >= 560)
  const nav = side ? (width >= 900 ? 220 : 76) : 0
  const content = width - nav
  return { width, height, short, side, nav, content, two: content >= 600 }
}

/** One row that slides sideways on a phone, so chips never wrap into a ragged second line. */
export function Chips({ children }: { children: ReactNode }) {
  const { two } = useLayout()
  return two ? <Row>{children}</Row> : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>{children}</ScrollView>
}

/** Cards in two columns when there is room, one when there is not. */
export function Grid({ children }: { children: ReactNode }) {
  const { two } = useLayout()
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' }}>
    {Children.toArray(children).map((child, i) => <View key={i} style={{ width: two ? '48%' : '100%', flexGrow: 1 }}>{child}</View>)}
  </View>
}

/** Side by side when there is room, stacked when there is not. */
export function Columns({ children, side, sideFirst }: { children: ReactNode; side: ReactNode; /** On a narrow screen, put the side above. */ sideFirst?: boolean }) {
  const { two: wide, content } = useLayout()
  return <View style={{ flexDirection: wide ? 'row' : sideFirst ? 'column-reverse' : 'column', gap: content >= 1000 ? 28 : 16, alignItems: wide ? 'flex-start' : 'stretch' }}>
    <View style={{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }}>{children}</View>
    <View style={{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }}>{side}</View>
  </View>
}

export function Screen({ children, title, eyebrow, lead, width = 720 }: { children: ReactNode; title: string; eyebrow?: string; lead?: string; width?: number }) {
  const c = useTheme()
  const { content: room, short } = useLayout()
  const big = room >= 680 && !short
  const pad = big ? 36 : 18
  const maxWidth = width + pad * 2
  const router = useRouter()
  const path = usePathname().replace(/\/$/, '')
  return <GlassPage initialHeight={short ? 62 : big ? 102 : 82} header={
    <View style={{ width: '100%', maxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: pad, paddingVertical: short ? 6 : big ? 18 : 12 }}>
      {path !== '/app' && <IconButton icon="arrow-left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace(path.startsWith('/app') ? '/app' : '/'))} />}
      <View style={{ flex: 1, gap: 3 }}>
        {eyebrow && !short && <T kind="eyebrow">{eyebrow}</T>}
        <T kind="title" style={{ fontSize: short ? 24 : big ? 44 : 32, lineHeight: short ? 30 : big ? 48 : 36 }}>{title}</T>
      </View>
      <ThemeToggle />
    </View>
  } content={{ maxWidth, paddingHorizontal: pad, paddingTop: short ? 10 : 20, paddingBottom: short ? 24 : 64, gap: 16 }}>
    {lead && <T color={c.muted} style={{ fontSize: big ? 18 : 16 }}>{lead}</T>}
    {Children.map(children, (child, i) => child ? <Reveal index={i} style={{ gap: 16 }}>{child}</Reveal> : null)}
  </GlassPage>
}
