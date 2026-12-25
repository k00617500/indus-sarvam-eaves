import { useRouter } from 'expo-router'
import { useState } from 'react'
import { parseData } from '../../src/core/data'
import { Button, Card, Check, Field, Note, Row, Screen, T } from '../../src/design/ui'
import { PlacePicker } from '../../src/features/PlacePicker'
import { AboutFields, LanguageFields, PreferenceFields, PurposeFields } from '../../src/features/ProfileFields'
import { useInstall } from '../../src/platform/install'
import { saveFile } from '../../src/platform/share'
import { useApp } from '../../src/state'

const SECTIONS = ['You', 'Languages', 'Purposes', 'Place', 'Preferences'] as const

export default function Settings() {
  const app = useApp()
  const router = useRouter()
  const { how, install } = useInstall()
  const [open, setOpen] = useState<(typeof SECTIONS)[number] | ''>('')
  const [useOwn, setUseOwn] = useState(app.hasKey)
  const [key, setKey] = useState('')
  const [remember, setRemember] = useState(false)
  const [backup, setBackup] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [note, setNote] = useState('')

  function restore() {
    const data = parseData(backup.trim())
    if (!data) return setNote('That is not an eaves backup. Nothing was changed.')
    app.update(() => data); setBackup(''); setNote('Backup restored.')
  }
  return (
    <Screen eyebrow="Yours" title="Profile" lead="Everything here stays on this device.">
      <Row>{SECTIONS.map(s => <Button key={s} label={s} selected={open === s} onPress={() => setOpen(open === s ? '' : s)} />)}</Row>
      {open ? <Card>
        {open === 'You' && <AboutFields />}
        {open === 'Languages' && <LanguageFields />}
        {open === 'Purposes' && <PurposeFields />}
        {open === 'Place' && <PlacePicker />}
        {open === 'Preferences' && <PreferenceFields />}
      </Card> : null}

      <Card>
        <T kind="heading">Sarvam (optional)</T>
        <Check label="Use my own Sarvam key" checked={useOwn} onPress={() => { if (useOwn && app.hasKey) void app.dropKey(); setUseOwn(!useOwn) }} />
        {!useOwn && <T kind="small">Off. Eaves sends nothing you say or type anywhere.</T>}
        {useOwn && <>
          <T kind="small">With a key, the recordings and text you choose to process go from your device to Sarvam, and Sarvam bills your account. Check current prices and your balance on their dashboard. Anyone who can use this device, or another site hosted at the same web address, could read a remembered key.</T>
          {app.hasKey ? <><Note text="A key is set." /><Button label="Remove key" kind="danger" onPress={() => void app.dropKey()} /></> : <>
            <Field label="Sarvam API key" value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" />
            <Check label="Remember it on this device" checked={remember} onPress={() => setRemember(!remember)} />
            <Button kind="primary" label="Use this key" disabled={key.trim().length < 8} onPress={() => void app.useKey(key, remember).then(() => setKey(''))} />
          </>}
        </>}
      </Card>

      <Card>
        <T kind="heading">Your data</T>
        <T kind="small">The backup holds your profile, progress, saved phrases and recent translations. It never contains your key.</T>
        <Row>
          <Button icon="download" label="Export backup" onPress={() => void saveFile('eaves-backup.json', JSON.stringify(app.data))} />
          <Button label="Clear history" onPress={() => { app.update(() => ({ history: [], heard: [], words: {}, fixes: {} })); setNote('Translations, language guesses and word counts cleared.') }} />
        </Row>
        <Field label="Restore: paste a backup here" value={backup} onChangeText={setBackup} multiline />
        <Button label="Restore" disabled={!backup.trim()} onPress={restore} />
        <Button kind="danger" icon="trash-2" label={confirm ? 'Tap again to delete everything' : 'Delete all my data'}
          onPress={() => (confirm ? void app.erase().then(() => router.replace('/')) : setConfirm(true))} />
        <Note text={note} />
      </Card>

      <Card>
        <T kind="heading">This device</T>
        <T kind="small">Offline: landing page, built-in phrases, practice and progress. Needs internet and your key: listening, open translation and Sarvam voices. Sign reading works in the web app after its files have downloaded once.</T>
        <T kind="small">{how}</T>
        <Row>
          {install && <Button icon="download" label="Install Eaves" onPress={install} />}
          <Button label="Privacy and help" onPress={() => router.push('/privacy')} />
          <Button label="Run setup again" onPress={() => router.push('/onboarding')} />
        </Row>
      </Card>
    </Screen>)
}
