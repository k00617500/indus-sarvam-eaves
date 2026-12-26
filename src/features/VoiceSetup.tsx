import { useState } from 'react'
import { View } from 'react-native'
import type { Clip } from '../core/clip'
import { useTheme } from '../design/theme'
import { Bar, Button, Card, Check, Note, Row, T } from '../design/ui'
import { dropOwn, makeOwn, useMine, useOwn } from './myVoice'
import { Player } from './Player'
import { playTrack } from './tracks'
import { Recorder } from './Recorder'
import { errorText, speechOf } from './useSay'

/** Google asks for these exact words, in the speaker's own voice, before it will copy a voice. */
const CONSENT = 'I am the owner of this voice and I consent to Google using this voice to create a synthetic voice model.'
const READ = [
  ['English', 'The market opens at six, and by seven the whole street smells of coffee and warm bread. I usually walk there slowly, say good morning to everyone, and buy two mangoes for the way home.'],
  ['Filipino', 'Alas sais nagbubukas ang palengke, at pagdating ng alas siyete amoy kape at mainit na tinapay na ang buong kalye. Dahan-dahan akong naglalakad, bumabati sa lahat, at bumibili ng dalawang mangga pauwi.'],
] as const
/** Sarvam uses at most 15 seconds. */
const MOST = 14.5, LEAST = 6

/** Permission, two short recordings, then a real test. Nothing is called ready until a service has spoken with it. */
export function VoiceSetup({ onDone }: { onDone?: () => void }) {
  const c = useTheme()
  const own = useOwn()
  const [redo, setRedo] = useState(false)
  const [yes, setYes] = useState(false)
  const [consent, setConsent] = useState<Clip | null>(null)
  const [sample, setSample] = useState<Clip | null>(null)
  const [words, setWords] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sure, setSure] = useState(false)
  if (own && !redo) return <Card>
    <T kind="label">Your voice</T>
    <T kind="heading">Ready to read for you</T>
    <T>{own.sarvam ? 'It works in English, Indian languages and the other languages Google can speak.' : 'It works through Google. Sarvam did not accept it, so English and Indian languages use a standard voice.'}</T>
    <Player track={{ id: 'own-sample', title: 'Your own recording', seconds: own.seconds, load: async () => ({ sound: { base64: own.sample }, note: 'Your own recording' }) }} />
    {own.on && <><T kind="small">And your AI voice, saying something new</T><Player track={speechOf('Hello! This is my voice, speaking through eaves.', own.sarvam ? 'en' : 'tl')} /></>}
    <Check label="Read translations in my voice" checked={own.on} onPress={() => void useMine(!own.on)} />
    <Row>
      <Button icon="refresh-cw" label="Replace it" onPress={() => { setRedo(true); setYes(false); setConsent(null); setSample(null) }} />
      <Button kind="danger" icon="trash-2" label={sure ? 'Tap again to delete it' : 'Delete my voice'} onPress={() => { if (!sure) return setSure(true); setSure(false); void dropOwn() }} />
    </Row>
    <T kind="small">Both recordings stay on this device. The sample is sent only when something is read in your voice.</T>
  </Card>
  const step = !yes ? 0 : !consent ? 1 : !sample ? 2 : 3
  const short = !!sample && sample.seconds < LEAST
  async function make() {
    setBusy(true); setError('')
    try {
      const made = await makeOwn(await sample!.base64(), await consent!.base64(), sample!.seconds, 'Hello! This is my voice, speaking through eaves.')
      setRedo(false)
      void playTrack({ id: 'own-first', title: 'Your voice', load: async () => ({ sound: { base64: made.audio }, note: 'Your voice, made by AI' }) })
      onDone?.()
    } catch (e) { setError(`Your voice was not made. ${errorText(e)}${(e as { status?: number }).status === 503 ? '' : ' Your recordings are still here, so you can try again.'}`) } finally { setBusy(false) }
  }
  return <View style={{ gap: 16 }}>
    <Row style={{ flexWrap: 'nowrap' }}><Bar value={step / 3} label="Voice setup" /><T kind="small">{Math.min(step + 1, 3)} of 3</T></Row>
    <Card>
      <T kind="heading">1. Your permission</T>
      <Check label="This is my own voice. eaves may send it to Sarvam and Google to make speech for me." checked={yes} onPress={() => { setYes(!yes); setConsent(null); setSample(null) }} />
      <T kind="small">Only record yourself. On Google’s free plan, what you send may be used to improve its products. Google compares both recordings, and no voice is made if they are not the same person. You can delete it at any time.</T>
    </Card>
    {yes && <Card>
      <T kind="heading">2. Say that you agree</T>
      <T kind="small">Read this out loud, exactly as written.</T>
      <T style={{ fontSize: 20, lineHeight: 30 }}>{CONSENT}</T>
      <Recorder small clip={consent} onClip={setConsent} limit={20} busy={busy} />
    </Card>}
    {yes && consent && <Card>
      <T kind="heading">3. Read a little</T>
      <T kind="small">In a quiet room, in your normal voice. Ten seconds or more is best. It stops by itself at 14 seconds.</T>
      <Row>{READ.map(([l], i) => <Button key={l} label={l} selected={i === words} onPress={() => setWords(i)} />)}</Row>
      <T style={{ fontSize: 20, lineHeight: 30 }}>{READ[words]![1]}</T>
      <Recorder small clip={sample} onClip={setSample} limit={MOST} busy={busy} />
      {short && <Note bad text="That was a bit short. Record again and read for at least 6 seconds." />}
    </Card>}
    {sample && !short && <Button kind="primary" icon="check" label={busy ? 'Making your voice. This can take a minute…' : 'Make my voice'} disabled={busy} onPress={() => void make()} />}
    <Note text={error} bad />
    {own && redo && <Button kind="plain" label="Keep the old one" disabled={busy} onPress={() => setRedo(false)} style={{ alignSelf: 'flex-start' }} />}
    {!own && <T kind="small" color={c.muted}>Until then, translations are read in a standard AI voice.</T>}
  </View>
}
