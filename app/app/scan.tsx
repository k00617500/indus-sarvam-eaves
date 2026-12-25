import * as ImagePicker from 'expo-image-picker'
import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { Image } from 'react-native'
import { LANGUAGES, type Lang } from '../../src/core/places'
import { detectScript } from '../../src/core/script'
import { Bar, Button, Card, Field, Note, Row, Screen, T } from '../../src/design/ui'
import { handOff } from '../../src/features/handoff'
import { errorText } from '../../src/features/useSay'
import { OCR_PACKS, ocrSupported, readText, rotate } from '../../src/platform/ocr'
import { useApp } from '../../src/state'

export default function Scan() {
  const app = useApp()
  const router = useRouter()
  const [image, setImage] = useState('')
  const [turns, setTurns] = useState(0)
  const [script, setScript] = useState<Lang>(OCR_PACKS[app.lang] ? app.lang : 'en')
  const [text, setText] = useState('')
  const [progress, setProgress] = useState<number | null>(null)
  const [sure, setSure] = useState<number | null>(null)
  const [error, setError] = useState('')
  const abort = useRef<AbortController | null>(null)

  async function pick(camera: boolean) {
    setError('')
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setError('The camera was not allowed. Choose a photo instead.')
      const out = await (camera ? ImagePicker.launchCameraAsync({ quality: 0.9 }) : ImagePicker.launchImageLibraryAsync({ quality: 0.9 }))
      const asset = out.canceled ? null : out.assets[0]
      if (!asset) return
      if ((asset.fileSize ?? 0) > 15_000_000) return setError('That photo is over 15 MB. Use a smaller one.')
      setImage(asset.uri); setTurns(0); setText(''); setSure(null)
    } catch { setError('Could not open that picture.') }
  }

  async function read() {
    const control = new AbortController()
    abort.current = control
    setError(''); setProgress(0); setSure(null)
    try {
      const pack = script === 'en' ? 'eng' : OCR_PACKS[script]!.file
      const out = await readText(await rotate(image, turns), pack, setProgress, control.signal)
      if (control.signal.aborted) return
      setText(out.text); setSure(out.confidence)
      if (!out.text) setError('No text found. Try a sharper, straighter, brighter photo, or type it.')
    } catch (e) { if (!control.signal.aborted) setError(errorText(e)) } finally { if (abort.current === control) setProgress(null) }
  }

  const found = detectScript(text)
  const pack = script === 'en' ? { mb: 3 } : OCR_PACKS[script]
  return (
    <Screen width={1080} eyebrow="Read it" title="Scan" lead="Signs, menus, labels and notices. Read on this device.">
      {ocrSupported ? <Row>
        <Button kind="primary" icon="camera" label="Take photo" onPress={() => pick(true)} />
        <Button icon="image" label="Choose photo" onPress={() => pick(false)} />
      </Row> : <Note text="Reading photos is not in the phone app yet. Use the web app for that, or type the words below." />}
      {image ? <Card>
        <Image source={{ uri: image }} accessibilityLabel="The photo to read" resizeMode="contain" style={{ width: '100%', height: 240, transform: [{ rotate: `${turns * 90}deg` }] }} />
        <T kind="label">What script is on it?</T>
        <Row>
          {(['en', ...Object.keys(OCR_PACKS)] as Lang[]).map(k => <Button key={k} label={LANGUAGES[k]} selected={script === k} onPress={() => setScript(k)} />)}
        </Row>
        <Row>
          <Button icon="rotate-cw" label="Rotate" disabled={progress !== null} onPress={() => setTurns((turns + 1) % 4)} />
          <Button kind="primary" label="Read text" disabled={progress !== null} onPress={read} />
          {progress !== null && <Button label="Cancel" onPress={() => { abort.current?.abort(); setProgress(null) }} />}
          <Button kind="plain" label="Remove photo" onPress={() => { abort.current?.abort(); setImage(''); setText(''); setProgress(null) }} />
        </Row>
        <T kind="small">First time for a script downloads about {pack?.mb ?? 3} MB plus a 4 MB reader from this site.</T>
        {progress !== null && <Bar value={progress} label="Reading progress" />}
      </Card> : null}
      <Note text={error} bad />
      <Card>
        <Field label="Text (correct anything that was misread)" value={text} onChangeText={setText} multiline maxLength={1000} />
        {sure !== null && text ? <Note text={sure < 0.6 ? 'The reading is uncertain. Compare it with the sign.' : 'Compare it with the sign before you rely on it.'} bad={sure < 0.6} /> : null}
        {found && <T kind="small">Script: {found.script}{found.langs.length ? `, used for ${found.langs.map(l => LANGUAGES[l]).join(' and ')} among others` : ''}. A script alone does not prove the language.</T>}
        <Button icon="repeat" label="Translate this" disabled={!text.trim()} onPress={() => { handOff(text.trim().slice(0, 500), found?.langs[0] ?? 'en'); router.push('/app/translate') }} />
      </Card>
    </Screen>)
}
