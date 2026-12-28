import { Drop } from '../../src/features/Drop'
import { AccountActions, Appearance } from '../../src/features/ProfileMenu'
import { InterfacePicker } from '../../src/features/InterfacePicker'
import { useLock } from '../../src/features/DeviceLock'
import { Tabs } from '../../src/design/Tabs'
import { ProfilePhoto } from '../../src/features/ProfilePhoto'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import * as Files from 'expo-document-picker'
import { File } from 'expo-file-system'
import { fromBackup, toCsv } from '../../src/core/csv'
import { act } from '../../src/providers/social'
import { Button, Card, Check, Field, Note, Row, Screen, T } from '../../src/design/ui'
import { PlacePicker } from '../../src/features/PlacePicker'
import { AboutFields, LanguageFields, PreferenceFields, PurposeFields } from '../../src/features/ProfileFields'
import { GenderFields, VoicePicker } from '../../src/features/VoicePicker'
import { InstallButton } from '../../src/features/Install'
import { saveFile } from '../../src/platform/share'
import { useApp } from '../../src/state'

/** Language comes first: every page follows it. */
const SECTIONS = ['Language', 'You', 'Avatar', 'Voice', 'Purposes', 'Place', 'Preferences', 'Data', 'App'] as const

export default function Settings() {
  const { lock } = useLock()
  const { tab } = useLocalSearchParams<{ tab?: string }>()
  const [eraseError, setEraseError] = useState('')
  const app = useApp()
  const router = useRouter()
  const [open, setOpen] = useState<(typeof SECTIONS)[number]>(SECTIONS.find(x => x.toLowerCase() === tab) ?? 'Language')
  const [confirm, setConfirm] = useState(false)
  const [deleteEmail, setDeleteEmail] = useState('')
  const [note, setNote] = useState('')

  async function openFile(drop?: Blob) {
    try {
      if(drop)return restore(await drop.text())
      const picked = await Files.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'application/json', 'application/vnd.ms-excel', 'text/plain'], copyToCacheDirectory: true })
      if (picked.canceled) return
      // The page may not fetch data addresses, so the browser's own file is read directly.
      const asset = picked.assets[0]!
      restore(asset.file ? await asset.file.text() : await new File(asset.uri).text())
    } catch { setNote('That file could not be opened.') }
  }
  function restore(text: string) {
    const data = fromBackup(text)
    if (!data) return setNote('That is not an eaves backup. Nothing was changed.')
    app.update(d => ({ ...data, profile: { ...data.profile, account: d.profile.account, handle: d.profile.account ? d.profile.handle : '' } })); setNote('Backup restored.')
  }
  return (
    <Screen width={760} title="Settings" lead="Your progress stays on this device.">
      <Tabs label="settings sections" tabs={SECTIONS.map(s => [s, s] as const)} open={open} onOpen={setOpen} />
      {open === 'Data' ? <>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}><T kind="heading">Your data</T>
          <Button icon="lock" label="Lock now" onPress={() => lock(false)} />
          <Button label="Change PIN" onPress={() => lock(true)} /></Row>
        <T kind="small">Your profile, progress, saved phrases and translations in one file. The CSV opens in Excel or Sheets and can be restored here too. Recordings, posts and your own voice are not in it.</T>
        <Row>
          <Button kind="primary" icon="download" label="Save as CSV" onPress={() => void saveFile(`eaves-backup-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(app.data))} />
          <Drop compact label="Restore a backup" pick={()=>void openFile()} warn={setNote} file={f=>{if(window.confirm('Replace your current progress with this backup?'))void openFile(f)}} />
          <Button label="Clear history" onPress={() => { app.update(() => ({ history: [], heard: [], words: {} })); setNote('Translations, language guesses and word counts cleared.') }} />
        </Row>
        <Check label="Show the assistant button on every page" checked={!app.data.floater.hidden} onPress={() => app.update(d => ({ floater: { x: 1, y: 1, hidden: !d.floater.hidden } }))} />
        {app.data.hidden.length > 0 && <><T kind="label">People you hid</T><Row>{app.data.hidden.map(h => <Button key={h} icon="eye" label={`Show @${h} again`} onPress={() => app.update(d => ({ hidden: d.hidden.filter(x => x !== h) }))} />)}</Row></>}
        {confirm && !!app.data.profile.account && <T kind="small">Your posts and scores go now. Messages from the last month stay out of sight for a week in case one is reported, and nobody can use your handle for 30 days.</T>}
        {confirm && <Field label="Email to confirm deletion" value={deleteEmail} onChangeText={setDeleteEmail} autoCapitalize="none" keyboardType="email-address" />}
        {confirm && <T kind="small">Eaves does not store an account email. This entry confirms your request and is not saved.</T>}
        <Button kind="danger" icon="trash-2" disabled={confirm && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(deleteEmail.trim())} label={confirm ? 'Delete account and data' : 'Delete account and data'}
          onPress={() => {
            if (!confirm) return setConfirm(true)
            // Public posts go first: once the secret is erased nobody could remove them.
            const { account, handle } = app.data.profile
            const wipe = () => app.erase().then(() => { lock(false); router.replace('/') }, () => setEraseError('This device could not be cleared. Try again.'))
            if (!account) return void wipe()
            void act(account, { type: 'leave', handle: handle || 'leaving' }).then(wipe,
              () => setEraseError('Could not confirm that your public posts were removed, so this device was not cleared. Try again when online.'))
          }} />
        <Note text={eraseError} bad />
        {eraseError ? <Button kind="danger" label="Delete from this device only (public posts stay)" onPress={() => void app.erase().then(() => { lock(false); router.replace('/') }, () => setEraseError('This device could not be cleared.'))} /> : null}
        <Note text={note} />
      </Card>
      </> : open === 'App' ? <>
      <Card style={{ flexGrow: 1 }}>
        <T kind="heading">This device</T><Appearance/>
        <T kind="small">Offline: landing page, built-in phrases, practice and progress. Also offline: the country map, New to this place and the sign alphabet. Needs internet: listening, open translation and AI voices. Offline scanning works on web after the language files download.</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <InstallButton style={{ flexGrow: 1, flexBasis: 180 }} />
          <AccountActions style={{ flexGrow: 1, flexBasis: 180 }} />
          <Button label="Privacy and help" icon="shield" style={{ flexGrow: 1, flexBasis: 180 }} onPress={() => router.push('/privacy')} />
          <Button label="Run setup again" icon="refresh-cw" style={{ flexGrow: 1, flexBasis: 180 }} onPress={() => router.push('/onboarding')} />
        </View>
      </Card>
      <Card tone="blue" style={{ flexGrow: 1 }}>
        <T>Built into Eaves. Online features share about 500 requests a day, with up to 30 a minute for each visitor.</T>
        <T kind="small">Recordings, text and photos you submit for AI processing go through the Eaves gateway to Sarvam. When Sarvam does not know a language, Google Gemini gets the same item, and ElevenLabs may read it aloud.</T>
        <Button label="Privacy details" onPress={() => router.push('/privacy')} />
      </Card>
      </> : <Card>
        {open === 'Language' && <><InterfacePicker /><T kind="small">Choose what you are learning and what you already speak. Home, Practice, Phrasebook, Challenges, Translate, Scan and Progress all follow this.</T><LanguageFields /></>}
        {open === 'Avatar' && <ProfilePhoto big={200} />}
        {open === 'You' && <AboutFields />}
        {open === 'Voice' && <><GenderFields /><VoicePicker /><Button icon="mic" label="Record your own voice" onPress={() => router.push('/app/voice')} /></>}
        {open === 'Purposes' && <PurposeFields />}
        {open === 'Place' && <PlacePicker />}
        {open === 'Preferences' && <PreferenceFields />}
      </Card>}
    </Screen>)
}
