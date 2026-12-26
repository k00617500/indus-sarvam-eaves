import type { ReactNode } from 'react'
import { Modal, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../design/theme'

/** A game has the whole screen to itself, away from the page it was started on. */
export function Stage({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const c = useTheme()
  return <Modal visible animationType="fade" onRequestClose={onClose}>
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16 }}>
        <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: 16 }}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  </Modal>
}
