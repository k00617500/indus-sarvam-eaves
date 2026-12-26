import { useState } from 'react'
import { View } from 'react-native'
import type { Said } from '../content/phrases'
import { useTheme } from '../design/theme'
import { Button, Field, Row, T } from '../design/ui'
import { useApp } from '../state'

/** For lessons made online: someone who knows the language can put a line right, and Eaves keeps their version. */
export function FixLine({ id, line }: { id: string; line: Said }) {
  const app = useApp(), c = useTheme(), key = `${app.lang}:${id}`
  const [open, setOpen] = useState(false), [native, setNative] = useState(line.native), [roman, setRoman] = useState(line.roman)
  if (!app.data.book[key]) return null
  if (!open) return <Button kind="plain" icon="edit-3" label={line.draft ? 'First draft. Fix this line' : 'Fix this line'} onPress={() => { setNative(line.native); setRoman(line.roman); setOpen(true) }} />
  const save = () => { app.update(d => ({ book: { ...d.book, [key]: { native: native.trim(), roman: roman.trim() || native.trim() } } })); setOpen(false) }
  return <View style={{ gap: 10, padding: 14, borderRadius: 16, backgroundColor: c.pane }}>
    <Field label="How it is really written" value={native} onChangeText={setNative} maxLength={200} /><Field label="In Latin letters" value={roman} onChangeText={setRoman} maxLength={200} />
    <Row><Button kind="primary" label="Save" disabled={!native.trim()} onPress={save} /><Button kind="plain" label="Cancel" onPress={() => setOpen(false)} /></Row>
    <T kind="small">Saved on this device and used in every lesson from now on.</T>
  </View>
}
