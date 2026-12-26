import type { ReactNode } from 'react'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { useTheme } from '../design/theme'
import { IconButton, useLayout } from '../design/ui'
import { Bar } from '../design/ui'

/** A window of pages over the app: a card on wide screens, the whole width at the bottom on phones. */
export function Overlay({ label, step, of, onClose, children, foot }: { label: string; step: number; of: number; onClose: () => void; children: ReactNode; foot?: ReactNode }) {
  const c = useTheme()
  const { width, height } = useLayout()
  const wide = width >= 640
  return <Modal visible transparent animationType="fade" onRequestClose={onClose} accessibilityViewIsModal>
    <View style={{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center', padding: wide ? 24 : 0 }}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#000000B8' }} />
      <View accessibilityLabel={label} style={{ width: '100%', maxWidth: 520, maxHeight: height * (wide ? .92 : .94), backgroundColor: c.panel, borderWidth: 1, borderColor: c.rim, borderRadius: 26, borderBottomLeftRadius: wide ? 26 : 0, borderBottomRightRadius: wide ? 26 : 0, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 22, paddingRight: 12, paddingTop: 12 }}><Bar value={step / of} label={`Page ${step} of ${of}`} /><IconButton icon="x" label="Close" onPress={onClose} /></View>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 22, paddingTop: 10, gap: 16 }}>{children}</ScrollView>
        {foot && <View style={{ padding: 16, paddingHorizontal: 22, borderTopWidth: 1, borderColor: c.line }}>{foot}</View>}
      </View>
    </View>
  </Modal>
}
