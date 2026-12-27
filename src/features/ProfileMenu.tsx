import { useRouter } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Linking, Modal, Platform, Pressable, View } from 'react-native'
import { Button, Card } from '../design/ui'
import { leaveDemo } from '../platform/account'
import { isDemo } from '../platform/demo'
import { useLock } from './DeviceLock'

export function AccountActions({ close }: { close?: () => void }) {
  const router = useRouter(), { lock } = useLock()
  const email = 'meryll.polaron@gmail.com'
  return <>
    <Button label="Send feedback" icon="mail" onPress={() => {
      close?.()
      void Linking.openURL('mailto:' + email + '?subject=Eaves%20feedback').catch(() =>
        Linking.openURL('https://mail.google.com/mail/?view=cm&fs=1&to=' + email + '&su=Eaves%20feedback'))
    }} />
    <Button label="About" icon="info" onPress={() => { close?.(); router.push('/about') }} />
    {!isDemo && <Button label="Sign out" icon="log-out" onPress={() => {
      close?.()
      if (Platform.OS === 'web') leaveDemo()
      else { lock(false); router.replace('/') }
    }} />}
  </>
}

export function ProfileMenu({ children }: { children: ReactNode }) {
  const [open, set] = useState(false), router = useRouter()
  const close = () => set(false)
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Your profile" accessibilityState={{ expanded: open }}
      onHoverIn={() => set(true)} onPress={() => set(true)} style={{ padding: 2 }}>{children}</Pressable>
    <Modal transparent visible={open} onRequestClose={close} animationType="fade">
      <Pressable accessibilityLabel="Close" style={{ flex: 1, backgroundColor: '#0004' }} onPress={close} />
      <View style={{ position: 'absolute', bottom: 24, left: 52, width: 230, maxWidth: '75%' }}>
        <Card>
          <Button label="Settings" icon="settings" onPress={() => { close(); router.navigate('/app/settings') }} />
          <AccountActions close={close} />
        </Card>
      </View>
    </Modal>
  </>
}
