import { useState } from 'react'
import { Modal, Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import { useTheme } from '../design/theme'
import { Button, T } from '../design/ui'
import { useInstall } from '../platform/install'

/** Installs with the browser's own prompt when there is one. Otherwise it shows the exact steps for this device. */
export function InstallButton({ primary, style }: { primary?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  const { how, install, done } = useInstall()
  const [open, setOpen] = useState(false)
  return <>
    <Button icon={done ? 'check' : 'download'} kind={primary ? 'primary' : 'quiet'} label={done ? 'Installed' : 'Install Eaves'} style={style} onPress={() => (install ? install() : setOpen(true))} />
    {open && <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <Pressable accessibilityLabel="Close" onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: '#000000B0', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Pressable accessible={false} onPress={() => {}} style={{ width: '100%', maxWidth: 420, backgroundColor: c.panel, borderRadius: 22, padding: 24, gap: 14, borderWidth: 1, borderColor: c.rim }}>
          <T kind="title" style={{ fontSize: 30, lineHeight: 36 }}>{done ? 'Eaves is installed' : 'Install Eaves'}</T>
          {how.map((h, i) => <View key={h} style={{ flexDirection: 'row', gap: 12 }}>{how.length > 1 && <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#22577A', alignItems: 'center', justifyContent: 'center' }}><T kind="label">{i + 1}</T></View>}<T style={{ flex: 1 }}>{h}</T></View>)}
          <Button kind="primary" label="Got it" onPress={() => setOpen(false)} />
        </Pressable></Pressable></Modal>}
  </>
}
