import { useState } from 'react'
import { View } from 'react-native'
import type { Clip } from '../core/clip'
import { CONSENT } from '../core/consent'
import { useTheme } from '../design/theme'
import { Bar, Button, Card, Check, Note, Row, T } from '../design/ui'
import { dropOwn, makeOwn, useMine, useOwn } from './myVoice'
import { Player } from './Player'
import { playTrack } from './tracks'
import { Recorder } from './Recorder'
import { errorText, speechOf } from './useSay'

/** Sarvam uses at most 15 seconds. */
const MOST = 14.5, LEAST = 6

/** Permission, one short recording, then a real test. Nothing is called ready until a service has spoken with it. */
export function VoiceSetup({ onDone }: { onDone?: () => void }) {
  const c = useTheme()
  const own = useOwn()
  const [redo, setRedo] = useState(false)
  const [yes, setYes] = useState(false)
  const [sample, setSample] = useState<Clip | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sure, setSure] = useState(false)
  if (own && !redo) return <Card>
    <T kind="label">Your voice</T>
    <T kind="heading">Ready to read for you</T>
    <T>It reads English and 11 Indian languages. Other languages use a standard voice. It is an AI copy, so it sounds close to you but not identical. Replace the recording to make it closer.</T>
    <Player track={{ id: 'own-sample', title: 'Your own recording', seconds: own.seconds, load: async () => ({ sound: { base64: own.sample }, note: 'Your own recording' }) }} />
    {own.on && <><T kind="small">And your AI voice, saying something new</T><Player track={speechOf('Hello! This is my voice, speaking through eaves.', 'en')} /></>}
    <Check label="Read translations in my voice" checked={own.on} onPress={() => void useMine(!own.on)} />
    <Row>
      <Button icon="refresh-cw" label="Replace it" onPress={() => { setRedo(true); setYes(false); setSample(null) }} />
      <Button kind="danger" icon="trash-2" label={sure ? 'Tap again to delete it' : 'Delete my voice'} onPress={() => { if (!sure) return setSure(true); setSure(false); void dropOwn() }} />
    </Row>
    <T kind="small">The recording stays on this device. It is sent only when something is read in your voice.</T>
  </Card>
  const short = !!sample && sample.seconds < LEAST, step = !yes ? 0 : !sample || short ? 1 : 2
  async function make() {
    setBusy(true); setError('')
    try {
      const audio = await makeOwn(await sample!.base64(), sample!.seconds, 'Hello! This is my voice, speaking through Eaves.')
      setRedo(false)
      void playTrack({ id: 'own-first', title: 'Your voice', load: async () => ({ sound: { base64: audio }, note: 'Your voice, made by AI' }) })
      onDone?.()
    } catch (e) { setError(`Your voice was not made. ${errorText(e)}${(e as { status?: number }).status === 503 ? '' : ' Your recording is still here, so you can try again.'}`) } finally { setBusy(false) }
  }
  return <View style={{ gap: 16 }}>
    <Row style={{ flexWrap: 'nowrap' }}><Bar value={step / 2} label="Voice setup" /><T kind="small">{Math.min(step + 1, 2)} of 2</T></Row>
    <Card>
      <T kind="heading">1. Your permission</T>
      <Check label="This is my own voice. Eaves may send this recording to Sarvam to make speech for me." checked={yes} onPress={() => { setYes(!yes); setSample(null) }} />
      <T kind="small">The recording stays on this device and you can delete it at any time.</T>
    </Card>
    {yes && <Card>
      <T kind="heading">2. Say that you agree</T>
      <T kind="small">Read this out loud the way you really talk: same tone, pitch, accent and loudness. Your AI voice copies this recording, so pick a quiet room. It is both your permission and your sample.</T>
      <T style={{ fontSize: 22, lineHeight: 33 }}>{CONSENT}</T>
      <Recorder small asIs clip={sample} onClip={setSample} limit={MOST} busy={busy} />
      {short && <Note bad text="That was a bit short. Record again and read the whole sentence." />}
    </Card>}
    {sample && !short && <Button kind="primary" icon="check" label={busy ? 'Making your voice…' : 'Make my voice'} disabled={busy} onPress={() => void make()} />}
    <Note text={error} bad />
    {own && redo && <Button kind="plain" label="Keep the old one" disabled={busy} onPress={() => setRedo(false)} style={{ alignSelf: 'flex-start' }} />}
    {!own && <T kind="small" color={c.muted}>Works in English and 11 Indian languages. Until then, translations are read in a standard AI voice.</T>}
  </View>
}
