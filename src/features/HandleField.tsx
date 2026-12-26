import { useEffect, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTheme } from '../design/theme'
import { Field, T } from '../design/ui'
import { findHandles, type Handle } from '../providers/talk'
import { Avatar } from './Avatar'

/** The add-a-friend box. It lists the people met most recently, then whoever is closest to what is typed. */
export function HandleField({ secret, value, onChange, onSubmit }: { secret: string; value: string; onChange: (v: string) => void; onSubmit: () => void }) {
  const c = useTheme()
  const [open, setOpen] = useState(false), [list, setList] = useState<Handle[]>([])
  const shut = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    if (!open) return
    let latest = true
    // Waits for a pause in the typing, and an older answer never replaces a newer one.
    const t = setTimeout(() => void findHandles(secret, value).then(found => { if (latest) setList(found) }), value ? 250 : 0)
    return () => { latest = false; clearTimeout(t) }
  }, [open, value, secret])
  useEffect(() => () => clearTimeout(shut.current), [])
  const pick = (h: string) => { onChange('@' + h); setOpen(false) }
  return <View style={{ gap: 6 }}>
    <Field label="Add a friend" value={value} onChangeText={v => { onChange(v); setOpen(true) }} maxLength={25} autoCapitalize="none" placeholder="@handle"
      onFocus={() => { clearTimeout(shut.current); setOpen(true) }} onBlur={() => { shut.current = setTimeout(() => setOpen(false), 200) }} onSubmitEditing={() => { setOpen(false); onSubmit() }} />
    {open && list.length > 0 && !(list.length === 1 && value === '@' + list[0]!.handle) && <View accessibilityRole="menu" style={{ borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, overflow: 'hidden' }}>
      <T kind="small" style={{ paddingHorizontal: 12, paddingTop: 8 }}>{value.replace('@', '') ? 'Closest first' : 'Recent'}</T>
      {list.map(h => <Pressable key={h.handle} accessibilityRole="menuitem" accessibilityLabel={`@${h.handle}`} onPress={() => pick(h.handle)} onFocus={() => clearTimeout(shut.current)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, minHeight: 48, backgroundColor: pressed ? c.tint : 'transparent' })}>
        <Avatar animal={h.face} name={h.handle} size={32} /><T kind="strong" lines={1}>@{h.handle}</T></Pressable>)}
    </View>}
  </View>
}
