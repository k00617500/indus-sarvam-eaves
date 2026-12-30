import { Flag } from './Flag'
import { useUI } from './locale'
import { Tour } from '../features/Tour'
import { usePlayer } from '../features/tracks'
import { LiveCount } from '../features/LiveCount'
import Svg, { Path } from 'react-native-svg'
import mark from './mark.json'
import { Surface, type Tone } from './Surface'
import { Glyph, type Icon } from './Glyph'
import { GlassPage } from './GlassPage'
import { Children, createContext, isValidElement, useContext, useEffect, useRef, type ComponentRef, type ReactNode } from 'react'
import { act, fx } from '../motion/fx'
import { Reveal } from '../motion/Reveal'
import { useReducedMotion } from '../motion/useReducedMotion'
import { usePathname, useRouter, type Href } from 'expo-router'
import { Animated, Easing, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View, type LayoutChangeEvent, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native'
import { rimOf } from '../core/rim'
import { groupOf, useMenuOpen } from './menu'
import { display, semibold, sans, serif, useTheme } from './theme'

export type { Icon } from './Glyph'
const kinds = {
  hero: [52, 54, serif], title: [40, 43, serif], heading: [25, 30, display], script: [30, 44, sans],
  body: [16, 25, sans], strong: [16, 24, semibold], small: [14, 21, sans], label: [14, 20, semibold], eyebrow: [14, 20, sans],
} as const
const tracking: Partial<Record<keyof typeof kinds, number>> = { hero: -1.4, title: -0.9, heading: -0.3 }

export function T({ children, literal, kind = 'body', color, style, center, lines }: { children: ReactNode; literal?: boolean; /** Cut off after this many lines. */ lines?: number; kind?: keyof typeof kinds; color?: string; style?: StyleProp<TextStyle>; center?: boolean }) {
  const c = useTheme()
  const tr = useUI()
  const [fontSize, lineHeight, fontFamily] = kinds[kind]
  return <Text {...(Platform.OS==='web' && typeof children==='string' && /^(Loading|Getting|Thinking|Reading|Writing|Preparing|Translating|Listening|Saving|Waiting|Checking|Generating|Opening|Connecting|Working|Scanning).*…$/.test(children)?{testID:'pending'}:{})} numberOfLines={lines} accessibilityRole={kind === 'hero' || kind === 'title' ? 'header' : undefined}
    style={[{ fontSize, lineHeight, fontFamily, letterSpacing: tracking[kind], color: color ?? (kind === 'small' || kind === 'eyebrow' ? c.muted : c.ink) },
      center && { textAlign: 'center' }, style]}>{!literal && typeof children === 'string' ? tr(children) : children}</Text>
}

export const Mark = ({ size = 24, color }: { size?: number; color?: string }) => {
  const c = useTheme()
  return <Svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <Path d={mark.path} fill={color ?? (c.bg === '#000000' ? c.action : c.ink)} fillRule="evenodd" />
  </Svg>
}
export const Wordmark = ({ color }: { color?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Mark size={31} color={color} /><T kind="heading" color={color} style={{ fontSize: 30, lineHeight: 35, letterSpacing: -1, fontFamily: display }}>eaves.</T></View>)

/** Letters that roll up one after another under a mouse. Other scripts stay whole, because splitting them breaks their shapes. */
function Label({ text, color, roll }: { text: string; color: string; roll: boolean }) {
  const style = { flexShrink: 1, fontFamily: semibold, fontSize: 15, color }
  if (!roll || Platform.OS !== 'web' || !/^[\x20-\x7e]+$/.test(text)) return <Text style={style}>{text}</Text>
  return <Text {...act('roll')} style={style}>{text.split(' ').map((w, i) => <Text key={i}>{i ? ' ' : ''}<Text {...act('word')}>{[...w].map((l, k) => <Text key={k} {...act('letter')}>{l}</Text>)}</Text></Text>)}</Text>
}
/** Arrows leave on one side and come back in on the other. */
export function Arrow({ name, color, size = 18 }: { name: Icon; color: string; size?: number }) {
  return <View {...act('relay')} style={{ overflow: 'hidden', width: size, height: size }}><Glyph name={name} size={size} color={color} /></View>
}

export function Button({ flag, label, onPress, icon, kind = 'quiet', disabled, selected, sent, style }: {
  flag?:string; label: string; onPress: () => void; icon?: Icon; kind?: 'primary' | 'quiet' | 'plain' | 'danger'; disabled?: boolean; selected?: boolean; /** Shows a tick and this word for a moment after it worked. */ sent?: string; style?: StyleProp<ViewStyle>
}) {
  const c = useTheme()
  const tr = useUI()
  label = tr(label)
  if (sent) sent = tr(sent)
  const bg = kind === 'primary' ? c.action : selected ? c.ink : kind === 'quiet' ? c.pane : 'transparent'
  const fg = kind === 'primary' ? '#12160A' : selected ? c.bg : kind === 'danger' ? c.danger : c.ink
  return (
    <Pressable {...(disabled && label.endsWith('…')?{testID:'pending'}:{})} {...(kind === 'quiet' ? act('fill') : kind === 'plain' && !icon ? act('pen') : {})} accessibilityRole="button" accessibilityLabel={sent ?? label} accessibilityState={{ disabled: !!disabled, selected }} aria-pressed={selected} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 44, maxWidth: '100%', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 11, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.75 : 1, transform: Platform.OS === 'web' ? undefined : [{ scale: pressed ? 0.96 : 1 }], borderWidth: kind === 'danger' || (kind === 'quiet' && !selected) ? 1 : 0, borderColor: kind === 'danger' ? c.danger : c.rim }, style]}>
      {sent ? <View {...act('sent')} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Glyph name="check" size={18} color={fg} /><Label text={sent} color={fg} roll={false} /></View> : <>
        {flag && <Flag code={flag} />}
        {icon && (icon.startsWith('arrow') ? <Arrow name={icon} color={fg} /> : <Glyph name={icon} size={18} color={fg} />)}
        <Label text={label} color={fg} roll={kind === 'primary'} />
      </>}
    </Pressable>)
}

export function IconButton({ icon, label, onPress, active }: { icon: Icon; label: string; onPress: () => void; active?: boolean }) {
  const c = useTheme()
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={{ width: 48, height: 48, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.ink : c.pane, borderWidth: 1, borderColor: c.rim }}>
    {icon.startsWith('arrow') ? <Arrow name={icon} size={20} color={active ? c.bg : c.ink} /> : <Glyph name={icon} size={20} color={active ? c.bg : c.ink} />}
  </Pressable>
}

/** Cards in a grid stretch, so every row has equal cards. */
const InGrid = createContext(false)
export const Card = ({ children, tone, style }: { children: ReactNode; tone?: Tone; style?: StyleProp<ViewStyle> }) => {
  const c = useTheme()
  const fill = useContext(InGrid)
  // Light is kept for the few cards that matter. Everything else is a clear pane.
  const lit = c.bg==='#000000' && !!tone && tone !== 'base' && tone !== 'soft'
  return <View {...fx(lit ? 'tilt' : 'card')} style={[{ backgroundColor: lit ? c.card : c.pane, overflow: 'hidden', borderRadius: 16, padding: 22, gap: 10 }, !lit && { borderWidth: 1, borderColor: c.rim }, fill && { flexGrow: 1 }, style]}>
    {lit && <Surface tone={tone} />}{children}
  </View>
}
/** A clear pane with a thin lit rim. */
export const Glass = ({ children, move, style }: { children: ReactNode; move?: 'trace' | 'brackets'; style?: StyleProp<ViewStyle> }) => {
  const c = useTheme()
  return <View {...(move ? act(move) : {})} style={[{ backgroundColor: c.pane, borderWidth: 1, borderColor: c.rim, borderRadius: 16, padding: 22, gap: 10 }, style]}>{children}</View>
}
export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }, style]}>{children}</View>)

export function Note({ text, bad }: { text?: string; bad?: boolean }) {
  const c = useTheme()
  return text ? <View accessibilityLiveRegion="polite"><T kind="small" color={bad ? c.danger : c.muted}>{text}</T></View> : null
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = useTheme(), tr = useUI()
  label = tr(label)
  if (props.placeholder) props.placeholder = tr(props.placeholder)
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
    style={{ height: 6, borderRadius: 3, backgroundColor: c.rim, overflow: 'hidden', flexGrow: 1, minWidth: 60 }}>
    <Animated.View style={{ width: grow.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), height: 6, backgroundColor: c.accent }} />
  </View>
}

/** One rule for every screen, including foldables: decide by the room the page really has. */
export function useLayout() {
  const { width, height } = useWindowDimensions()
  const short = height < 500 && width > height
  /** The menu goes to the side on desktops, and on short sideways screens where a bottom bar eats the height. */
  const side = width >= 900 || (short && width >= 560)
  const open = useMenuOpen()
  /** Room for the list of pages beside the icons. */
  const full = side && open && width >= 1080 && height >= 560
  const content = width - (Platform.OS === 'web' ? 2 * rimOf(width, height) : 0) - (full ? 360 : side ? 104 : 0)
  return { width, height, short, side, full, roomy: height >= 620, content, two: content >= 600 }
}

/** Slides the open one into view, so nobody has to hunt for where they are. */
const useShown = () => {
  const strip = useRef<ComponentRef<typeof ScrollView>>(null), shown = useRef(false)
  return { strip, show: (on: boolean) => (e: LayoutChangeEvent) => { if (!on || shown.current) return; shown.current = true; strip.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 24), animated: false }) } }
}

/** Pages inside a page: one rounded bar with the open one filled. */
export function Tabs<V extends string>({ options, value, onChange, label }: { options: readonly (readonly [V, string, Icon?])[]; value: V; onChange: (v: V) => void; label: string }) {
  const c = useTheme()
  const tr = useUI()
  const { strip, show } = useShown()
  return <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={label} style={{ flexGrow: 0, maxWidth: '100%', alignSelf: 'flex-start', borderRadius: 26, backgroundColor: c.pane, borderWidth: 1, borderColor: c.rim }} contentContainerStyle={{ padding: 4, gap: 2 }}>
    {options.map(([v, text, icon]) => <Pressable key={v} accessibilityRole="tab" accessibilityLabel={tr(text)} accessibilityState={{ selected: v === value }} aria-selected={v === value} onLayout={show(v === value)} onPress={() => onChange(v)}
      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 18, borderRadius: 22, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: v === value ? c.ink : 'transparent', opacity: pressed ? .7 : 1 })}>
      {icon && <Glyph name={icon} size={17} color={v === value ? c.bg : c.muted} />}<T kind="label" color={v === value ? c.bg : c.ink}>{text}</T></Pressable>)}
  </ScrollView>
}

/** One row that slides sideways on a phone, so chips never wrap into a ragged second line. */
export function Chips({ children }: { children: ReactNode }) {
  const { two } = useLayout(), { strip, show } = useShown()
  return two ? <View {...act('hop')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View> : <ScrollView {...act('hop')} ref={strip} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>{Children.map(children, child => child ? <View onLayout={show(isValidElement<{ selected?: boolean }>(child) && !!child.props.selected)}>{child}</View> : null)}</ScrollView>
}

/** Cards in two columns when there is room, one when there is not. */
export function Grid({ children, each }: { children: ReactNode; /** The least height of every card, so all rows match. */ each?: number }) {
  const { two } = useLayout()
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' }}>
    {Children.toArray(children).map((child, i) => <View key={i} style={{ width: two ? '48%' : '100%', flexGrow: 1, minWidth: 0, minHeight: two ? each : undefined }}><InGrid.Provider value>{child}</InGrid.Provider></View>)}
  </View>
}

/** Side by side when there is room, stacked when there is not. */
export function Columns({ children, side, sideFirst }: { children: ReactNode; side: ReactNode; /** On a narrow screen, put the side above. */ sideFirst?: boolean }) {
  const { two: wide, content } = useLayout()
  return <View style={{ flexDirection: wide ? 'row' : sideFirst ? 'column-reverse' : 'column', gap: content >= 1000 ? 28 : 16, alignItems: 'stretch' }}>
    <View style={{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }}>{children}</View>
    <View style={{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }}>{side}</View>
  </View>
}

export function Screen({ children, title, lead, width = 720, sky }: { children: ReactNode; title: string; lead?: string; width?: number; sky?: boolean }) {
  const c = useTheme()
  const { content: room, short, full, side } = useLayout()
  /** Room under the last item for the floating player. */
  const playing = !!usePlayer().track
  const big = room >= 680 && !short
  const pad = big ? 36 : 18
  const maxWidth = width + pad * 2
  const router = useRouter()
  const path = usePathname().replace(/\/$/, '')
  const tr = useUI()
  // The smallest phones keep one shortcut, and a long word makes the title smaller instead of breaking in two.
  const inApp = path.startsWith('/app'), camera = inApp && path !== '/app/scan', mic = inApp && path !== '/app/listen' && (room >= 330 || !camera)
  const free = room - pad * 2 - [path !== '/app', camera, mic].filter(Boolean).length * 60
  const fit = Math.max(18, Math.floor(free / (Math.max(...tr(title).split(/\s+/).map(w => w.length)) * .53)))
  const size = big ? 44 : Math.min(short ? 24 : 32, fit)
  const near = path.startsWith('/app') && !full ? groupOf(path).places : []
  return <GlassPage sky={sky} panel={side && path.startsWith('/app')} initialHeight={short ? 102 : big ? 150 : 126} header={
    <View style={{ width: '100%' }}>
    <View style={{ width: '100%', maxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: pad, paddingVertical: short ? 6 : big ? 18 : 12 }}>
      {path !== '/app' && <IconButton icon="arrow-left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace(path.startsWith('/app') ? '/app' : '/'))} />}
      <View style={{ flex: 1, gap: 3 }}>
        <T kind="title" style={{ fontSize: short ? Math.min(24, size) : size, lineHeight: short ? 30 : big ? 48 : size + 5 }}>{title}</T>
      </View>
      {big && path.startsWith('/app') && <LiveCount />}
      {camera && <IconButton label="Scan text" icon="camera" onPress={() => router.push('/app/scan')} />}
      {mic && <IconButton label="Listen to speech" icon="mic" onPress={() => router.push('/app/listen')} />}
    </View>
    <View style={{ width: '100%', maxWidth, alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingHorizontal: pad, paddingBottom: 8 }}>
      <Tour />{!big && path.startsWith('/app') && <LiveCount />}
    </View>
    </View>
  } content={{ maxWidth, paddingHorizontal: pad, paddingTop: short ? 10 : 20, paddingBottom: (short ? 24 : 64) + (playing ? 140 : 0), gap: 16 }}>
    {near.some(p=>p.path==='/app/audiobook') ? <Row>{near.map(p=><Button key={p.path} label={p.label} selected={p.path===path} onPress={()=>router.navigate(p.path as Href)} style={{flexGrow:1,flexBasis:120,paddingHorizontal:6}}/>)}</Row> : near.length > 1 && <Chips>{near.map(p => <Button key={p.path} label={p.label} selected={p.path === path} onPress={() => router.navigate(p.path as Href)} style={{ paddingHorizontal: 15 }} />)}</Chips>}
    {lead && <T color={c.muted} style={{ fontSize: big ? 18 : 16 }}>{lead}</T>}
    {Children.map(children, (child, i) => child ? <Reveal index={i} style={{ gap: 16 }}>{child}</Reveal> : null)}
  </GlassPage>
}
