import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Modal, Platform, Pressable, Vibration, View, type StyleProp, type ViewStyle } from 'react-native'
import { Glyph, type Icon } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, Row, T } from '../design/ui'

export interface Act { label: string; icon: Icon; run: () => void; danger?: boolean; /** Asked first, because it cannot be undone. */ confirm?: string }
/** Touch screens cannot hover, so what hover reveals is always shown there. */
const touch = Platform.OS !== 'web' || (typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches)

/** The list of things that can be done to one item. */
export function Sheet({ title, acts, onClose, first }: { title: string; acts: Act[]; onClose: () => void; /** Opens straight at this question. */ first?: Act }) {
  const c = useTheme()
  const [ask, setAsk] = useState<Act | undefined>(first)
  return <Modal visible transparent animationType="fade" onRequestClose={onClose} accessibilityViewIsModal>
    <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: '#000000A0', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <Pressable accessible={false} onPress={() => {}} style={{ width: '100%', maxWidth: 380, backgroundColor: c.card, borderRadius: 16, padding: 18, gap: 6, borderWidth: 1, borderColor: c.line }}>
        <T kind="strong" lines={2} style={{ marginBottom: 6 }}>{ask ? ask.label + '?' : title}</T>
        {ask ? <><T>{ask.confirm!}</T><Row style={{ marginTop: 8 }}><Button kind="danger" icon="trash-2" label={ask.label} onPress={() => { onClose(); ask.run() }} /><Button label="Cancel" onPress={onClose} /></Row></>
          : <>{acts.map(a => <Button key={a.label} kind="plain" icon={a.icon} label={a.label} onPress={() => { if (a.confirm) setAsk(a); else { onClose(); a.run() } }} style={{ justifyContent: 'flex-start', paddingHorizontal: 6, minHeight: 48 }} />)}
            <Button label="Close" onPress={onClose} style={{ marginTop: 6 }} /></>}
      </Pressable>
    </Pressable>
  </Modal>
}

/** Hold, right-click, or use the small menu button. Moving the finger scrolls and never opens it. */
export function Hold({ title, acts, quick = [], onPress, label, children, style }: {
  title: string; acts: Act[]; /** Shown as buttons on hover or keyboard focus. */ quick?: Act[]; onPress?: () => void; label?: string; children: ReactNode; style?: StyleProp<ViewStyle>
}) {
  const c = useTheme()
  const [open, setOpen] = useState<Act | true>()
  const [near, setNear] = useState(false)
  const box = useRef<ComponentRef<typeof View>>(null)
  useEffect(() => {
    if (Platform.OS !== 'web') return
    const el = box.current as unknown as HTMLElement
    const menu = (e: Event) => { e.preventDefault(); setOpen(true) }
    const inside = () => setNear(true), left = (e: FocusEvent) => { if (!el.contains(e.relatedTarget as Node)) setNear(false) }
    el.addEventListener('contextmenu', menu); el.addEventListener('focusin', inside); el.addEventListener('focusout', left)
    return () => { el.removeEventListener('contextmenu', menu); el.removeEventListener('focusin', inside); el.removeEventListener('focusout', left) }
  }, [])
  const show = near || touch
  return <View ref={box} {...(Platform.OS === 'web' ? { onMouseEnter: () => setNear(true), onMouseLeave: () => setNear(false) } as object : {})} style={[{ flexDirection: 'row', alignItems: 'center', gap: 4 }, style]}>
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress ? label : undefined} accessibilityHint="Hold for more" delayLongPress={420} onPress={onPress}
      onLongPress={() => { if (Platform.OS === 'web') navigator.vibrate?.(12); else Vibration.vibrate(12); setOpen(true) }}
      style={({ pressed }) => [{ flex: 1, minWidth: 0, opacity: pressed ? .7 : 1 }, Platform.OS === 'web' && ({ WebkitTouchCallout: 'none', touchAction: 'pan-y' } as object)]}>{children}</Pressable>
    {[...(touch ? [] : quick), { label: 'More actions', icon: 'more-horizontal' as Icon, run: () => setOpen(true) } as Act].map(a =>
      <Pressable key={a.label} accessibilityRole="button" accessibilityLabel={`${a.label}: ${title.slice(0, 40)}`} onPress={() => (a.confirm ? setOpen(a) : a.run())} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center', opacity: show ? 1 : 0 }}>
        <Glyph name={a.icon} size={17} color={a.danger ? c.danger : c.muted} /></Pressable>)}
    {open && <Sheet title={title} acts={acts} first={open === true ? undefined : open} onClose={() => setOpen(undefined)} />}
  </View>
}
