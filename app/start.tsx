import { Drop } from '../src/features/Drop'
import * as Files from 'expo-document-picker'
import { File } from 'expo-file-system'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Platform, Pressable, View } from 'react-native'
import { fromBackup } from '../src/core/csv'
import { FIRST_ANIMAL } from '../src/core/animals'
import { GlassPage } from '../src/design/GlassPage'
import { Glyph, type Icon } from '../src/design/Glyph'
import { useTheme } from '../src/design/theme'
import { Button, Note, Row, T, Wordmark } from '../src/design/ui'
import { Avatar } from '../src/features/Avatar'
import { useLock } from '../src/features/DeviceLock'
import { PERSONAS } from '../src/core/demoData'
import { Reveal } from '../src/motion/Reveal'
import { demoAccount, enterDemo, leaveDemo } from '../src/platform/account'
import { useApp } from '../src/state'

/** The one question between the landing page and the app: new here, or coming back? */
export default function Start() {
  const router = useRouter(), app = useApp(), c = useTheme(), { open, lock } = useLock()
  const { name, avatar, animal } = app.data.profile, here = app.data.onboarded
  const [back, setBack] = useState(false), [note, setNote] = useState('')
  async function restore(drop?: Blob) {
    setNote('')
    try {
      const got = drop ? null : await Files.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'application/json', '*/*'], copyToCacheDirectory: true })
      if (got?.canceled) return
      const data = fromBackup(!got ? await drop!.text() : await (got.assets[0]!.file ? got.assets[0]!.file.text() : new File(got.assets[0]!.uri).text()))
      if (!data) return setNote('That is not an Eaves backup. Choose the CSV you saved in Settings.')
      // The secret behind a public handle is never in a backup, so the handle is chosen again.
      app.update(() => ({ ...data, onboarded: true, profile: { ...data.profile, handle: '' } })); router.push('/app')
    } catch { setNote('That file could not be opened. Try again.') }
  }
  const choice = (icon: Icon | null, title: string, text: string, run: () => void, main = false) => <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={run}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 18, padding: 20, minHeight: 104, borderRadius: 22, borderWidth: 1, borderColor: main ? c.action : c.rim, backgroundColor: pressed ? c.tint : c.pane })}>
    {icon ? <View style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: main ? c.action : c.soft }}><Glyph name={icon} size={24} color={main ? '#12160A' : c.ink} /></View> : <Avatar uri={avatar} animal={animal ?? FIRST_ANIMAL} name={name || 'You'} size={60} />}
    <View style={{ flex: 1, gap: 2 }}><T kind="heading">{title}</T><T kind="small">{text}</T></View><Glyph name="arrow-right" size={20} color={c.muted} />
  </Pressable>
  return <GlassPage header={<Row style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 12 }}><Wordmark /><Button kind="plain" icon="arrow-left" label="Back" onPress={() => (back ? setBack(false) : router.replace('/'))} /></Row>}
    content={{ flexGrow: 1, maxWidth: 520, padding: 24, gap: 26, justifyContent: 'center' }}>
    <Reveal key={String(back)} style={{ gap: 26 }}>
      <View style={{ gap: 8 }}><T kind="hero">{back ? 'Bring your progress back' : here ? 'Good to see you' : 'Have we met?'}</T>
        <T color={c.muted}>{back ? 'Your profile lives on your own device, not on a server. Choose the CSV backup you saved from the other one.' : here ? 'Your progress is on this device, right where you left it.' : 'No email and no password. Just a PIN for this device.'}</T></View>
      {back ? <View style={{ gap: 12 }}><Drop label="Choose my backup" detail="Eaves CSV or JSON" pick={()=>void restore()} warn={setNote} file={f=>{if(window.confirm('Restore your profile and progress from this backup?'))void restore(f)}} /><Button label="I have no backup. Start fresh" onPress={() => router.push('/onboarding')} /><Note text={note} bad /></View>
        : <View style={{ gap: 14 }}>
          {here ? choice(null, `Continue as ${name || 'me'}`, open ? 'Already unlocked' : 'Enter your PIN', () => router.push('/app'), true) : choice('star', 'I am new here', 'Choose a PIN and set up your profile', () => router.push('/onboarding'), true)}
          {here ? choice('user-plus', 'Someone else', 'Lock this profile, then start over from Settings', () => { lock(false); setNote('This device keeps one profile at a time. Save a CSV backup in Settings, delete the data there, and the next person can start.') }) : choice('log-in', 'I already have an account', 'Bring your progress from another device', () => setBack(true))}
          {Platform.OS === 'web' && !!demoAccount() && choice('log-out', 'Leave the demo', 'Back to your own account', leaveDemo)}
          {Platform.OS === 'web' && <View style={{ gap: 8 }}>
            <T kind="heading">Demo accounts</T>
            <T kind="small">Invented learners with their own progress, kept apart from yours. Type a PIN on the lock screen, or tap one.</T>
            {PERSONAS.map(p => <Pressable key={p.pin} accessibilityRole="button" accessibilityLabel={`Open ${p.name}’s demo account`} onPress={() => enterDemo(p.pin)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: demoAccount() === p.pin ? c.action : c.rim, backgroundColor: pressed ? c.tint : c.pane })}>
              <Avatar animal={p.animal} name={p.name} size={42} />
              <View style={{ flex: 1, minWidth: 0 }}><T kind="strong">{p.name}</T><T kind="small">{p.about}</T></View>
              <T kind="label" color={c.accent}>{p.pin}</T>
            </Pressable>)}
          </View>}
          <Note text={note} />
        </View>}
    </Reveal>
  </GlassPage>
}
