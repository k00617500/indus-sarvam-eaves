import { ProfilePhoto } from '../../src/features/ProfilePhoto'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { parseData } from '../../src/core/data'
import { act } from '../../src/providers/social'
import { Button, Card, Chips, Columns, Field, Note, Row, Screen, T } from '../../src/design/ui'
import { PlacePicker } from '../../src/features/PlacePicker'
import { AboutFields, LanguageFields, PreferenceFields, PurposeFields } from '../../src/features/ProfileFields'
import { GenderFields, VoicePicker } from '../../src/features/VoicePicker'
import { InstallButton } from '../../src/features/Install'
import { saveFile } from '../../src/platform/share'
import { useApp } from '../../src/state'

const SECTIONS = ['You', 'Voice', 'Languages', 'Purposes', 'Place', 'Preferences'] as const

export default function Settings() {
  const [eraseError, setEraseError] = useState('')
  const app = useApp()
  const router = useRouter()
  const [open, setOpen] = useState<(typeof SECTIONS)[number] | ''>('')
  const [backup, setBackup] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [note, setNote] = useState('')

  function restore() {
    const data = parseData(backup.trim())
    if (!data) return setNote('That is not an eaves backup. Nothing was changed.')
    app.update(d => ({ ...data, profile: { ...data.profile, account: d.profile.account ?? data.profile.account } })); setBackup(''); setNote('Backup restored.')
  }
  return (
    <Screen width={1080} title="Profile" lead="Your progress stays on this device.">
      <Columns side={<>
      <Card>
        <T kind="heading">Your data</T>
        <T kind="small">The backup holds your profile, progress, saved phrases and recent translations. Posts and their photos are excluded; your profile photo is included. Recordings and your own voice stay out of it.</T>
        <Row>
          <Button icon="download" label="Export backup" onPress={() => void saveFile('eaves-backup.json', JSON.stringify({ ...app.data, profile: { ...app.data.profile, account: undefined } }))} />
          <Button label="Clear history" onPress={() => { app.update(() => ({ history: [], heard: [], words: {} })); setNote('Translations, language guesses and word counts cleared.') }} />
        </Row>
        <Field label="Restore: paste a backup here" value={backup} onChangeText={setBackup} multiline />
        <Button label="Restore" disabled={!backup.trim()} onPress={restore} />
        <Button kind="danger" icon="trash-2" label={confirm ? 'Tap again to delete everything' : 'Delete all my data'}
          onPress={() => {
            if (!confirm) return setConfirm(true)
            // Public posts go first: once the secret is erased nobody could remove them.
            const { account, handle } = app.data.profile
            const wipe = () => app.erase().then(() => router.replace('/'), () => setEraseError('This device could not be cleared. Try again.'))
            if (!account) return void wipe()
            void act(account, { type: 'leave', handle: handle || 'leaving' }).then(wipe,
              () => setEraseError('Could not confirm that your public posts were removed, so this device was not cleared. Try again when online.'))
          }} />
        <Note text={eraseError} bad />
        {eraseError ? <Button kind="danger" label="Delete from this device only (public posts stay)" onPress={() => void app.erase().then(() => router.replace('/'), () => setEraseError('This device could not be cleared.'))} /> : null}
        <Note text={note} />
      </Card>

      <Card style={{ flexGrow: 1 }}>
        <T kind="heading">This device</T>
        <T kind="small">Offline: landing page, built-in phrases, practice and progress. Also offline: the country map, New to this place and the sign alphabet. Needs internet: listening, open translation and AI voices. Offline scanning works on web after the language files download.</T>
        <Row>
          <InstallButton />
          <Button label="Privacy and help" onPress={() => router.push('/privacy')} />
          <Button label="Run setup again" onPress={() => router.push('/onboarding')} />
        </Row>
      </Card>
      </>}>
      <Card><ProfilePhoto big={200} /></Card>
      <Chips>{SECTIONS.map(s => <Button key={s} label={s} selected={open === s} onPress={() => setOpen(open === s ? '' : s)} />)}</Chips>
      {open ? <Card>
        {open === 'You' && <AboutFields />}
        {open === 'Voice' && <><GenderFields /><VoicePicker /></>}
        {open === 'Languages' && <LanguageFields />}
        {open === 'Purposes' && <PurposeFields />}
        {open === 'Place' && <PlacePicker />}
        {open === 'Preferences' && <PreferenceFields />}
      </Card> : null}

      <Card tone="blue" style={{ flexGrow: 1 }}>
        <T kind="heading">Sarvam and Google AI</T>
        <T>Built into Eaves. Online features share 100 requests a day, with up to 10 per minute per IP address.</T>
        <T kind="small">Recordings, text and photos you submit for AI processing go through the eaves gateway to Sarvam, Google Gemini or both.</T>
        <Button label="Privacy details" onPress={() => router.push('/privacy')} />
      </Card>
      </Columns>
    </Screen>)
}
