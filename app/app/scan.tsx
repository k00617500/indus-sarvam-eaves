import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { identify, sameCode } from '../../src/core/identify'
import { nameOf } from '../../src/core/languages'
import { sarvamCode } from '../../src/core/support'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Chips, Columns, Field, IconButton, Note, Row, Screen, T } from '../../src/design/ui'
import { Camera, liveCamera, type Shot } from '../../src/features/Camera'
import { handOff } from '../../src/features/handoff'
import { Hold } from '../../src/features/Hold'
import { LanguagePicker } from '../../src/features/LanguagePicker'
import { Player } from '../../src/features/Player'
import { errorText, say, speechOf } from '../../src/features/useSay'
import { OCR_PACKS, ocrSupported, readText } from '../../src/platform/ocr'
import { SAMPLES } from '../../src/core/samples'
import { drawSample } from '../../src/platform/samples'
import { copyText } from '../../src/platform/share'
import { scanPage, see, translate } from '../../src/providers/sarvam'
import { useApp } from '../../src/state'

/** `sure` is null when the reader gives no figure. */
interface Block { box: number[] | null; text: string; code: string; sure: number | null; clear: boolean; translation: string; /** The words and the reader do not agree on the language. */ unsure?: boolean }
const COLORS = ['#DFFA56', '#75EEFF', '#FFB37A', '#E6B6FF', '#9DF2D1', '#FF8FA3']

/** The reader's language is checked against the words, on this device. Agreement raises trust and a clash lowers it. */
async function settle(b: Block): Promise<Block> {
  const code = sameCode(b.code), words = (await identify(b.text))[0], long = b.text.trim().split(/\s+/).length >= 4
  if (!nameOf(code)) return { ...b, code: words && words.share > .6 ? words.code : 'und', sure: words?.share ?? null }
  if (words && long && words.code !== code && words.share > .9) return { ...b, code, sure: null, unsure: true }
  return { ...b, code }
}

export default function Scan() {
  const router = useRouter()
  const app = useApp()
  const c = useTheme()
  const [photo, setPhoto] = useState<Shot>()
  const [live, setLive] = useState(false)
  const [mode, setMode] = useState<'scene' | 'page' | 'offline'>('scene')
  const [script, setScript] = useState(OCR_PACKS[0]!)
  const [to, setTo] = useState<string>('en')
  const [picking, setPicking] = useState<'' | 'to' | 'fix' | 'script'>('')
  const [blocks, setBlocks] = useState<Block[] | null>(null)
  const [about, setAbout] = useState('')
  const [by, setBy] = useState('')
  const [chosen, setChosen] = useState(0)
  const [progress, setProgress] = useState<number | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [width, setWidth] = useState(0)
  const job = useRef<AbortController>(undefined)
  useEffect(() => () => job.current?.abort(), [])
  /** Goes up with each new photo or language, so a slow translation never lands on other words. */
  const turn = useRef(0)
  const reset = () => { turn.current++; job.current?.abort(); setBlocks(null); setAbout(''); setBy(''); setChosen(0); setProgress(null); setBusy(''); setError(''); setPicking('') }

  async function pick(camera: boolean) {
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setError('Camera access was blocked. Choose a photo instead.')
      const out = await (camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ quality: .94 })
      const a = out.assets?.[0]
      if (out.canceled || !a) return
      if ((a.fileSize ?? 0) > 15_000_000) return setError('Choose a photo smaller than 15 MB.')
      use({ uri: a.uri, width: a.width, height: a.height })
    } catch { setError('Could not open that picture.') }
  }
  const use = (shot: Shot) => { setNote(''); reset(); setLive(false); setPhoto(shot); void read(shot) }
  async function turnPhoto() {
    reset()
    const out = await (await ImageManipulator.manipulate(photo!.uri).rotate(90).renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: .92 })
    setPhoto({ uri: out.uri, width: out.width, height: out.height })
  }
  async function read(shot = photo, how = mode, pack = script) {
    if (!shot) return
    reset()
    const stop = job.current = new AbortController(), gone = () => stop.signal.aborted
    setBusy('Finding text…')
    try {
      let found: Block[], source: string, scene = ''
      if (how === 'offline') {
        setProgress(0)
        const rows = await readText(shot.uri, pack, p => { if (!gone()) setProgress(p) }, stop.signal)
        found = rows.map(r => ({ box: r.box, text: r.text, code: pack.code || 'und', sure: null, clear: r.confidence >= .8, translation: '' })); source = pack.model ? 'Read on this device by PaddleOCR' : 'Read on this device by Tesseract'
      } else {
        const ctx = ImageManipulator.manipulate(shot.uri)
        if (Math.max(shot.width, shot.height) > 1600) ctx.resize(shot.width > shot.height ? { width: 1600 } : { height: 1600 })
        const image = await ctx.renderAsync()
        let jpeg = await image.saveAsync({ format: SaveFormat.JPEG, compress: .85, base64: true })
        if ((jpeg.base64?.length ?? 0) > 1_890_000) jpeg = await image.saveAsync({ format: SaveFormat.JPEG, compress: .5, base64: true })
        if (!jpeg.base64 || jpeg.base64.length > 1_890_000) throw new Error('This photo is too detailed to send. Crop it around the words and try again.')
        if (gone()) return
        const data = 'data:image/jpeg;base64,' + jpeg.base64
        if (how === 'page') {
          const out = await scanPage(data)
          found = out.text.trim() ? [{ box: null, text: out.text, code: out.language, sure: null, clear: out.clear, translation: '' }] : []; source = 'Read by Sarvam Document AI'
        } else {
          const out = await see(data, to, stop.signal)
          found = out.regions.map(r => ({ box: r.box, text: r.text, code: r.code, sure: r.confidence, clear: r.clear, translation: r.translation })); scene = out.about
          source = out.by === 'gemini' ? 'Read by Google Gemini' : 'Read by Sarvam, which marks the main sign only'
        }
      }
      if (gone()) return
      const likely = how === 'offline' ? pack.likely : undefined, checked = (await Promise.all(found.map(settle))).map(b => (likely && !nameOf(b.code) ? { ...b, code: likely, sure: null, unsure: true } : b))
      if (gone()) return
      if (!checked.length) throw new Error('No readable text was found. Move closer, hold the camera straight and use good light.')
      setBlocks(checked); setAbout(scene); setBy(source)
    } catch (e) {
      if (gone()) return
      // With no service or no connection, the reader on this device takes over by itself.
      const status = (e as { status?: number }).status
      if (how === 'scene' && ocrSupported && (status === 503 || status === 0)) { setMode('offline'); setNote(`${errorText(e)} Reading on this device instead, as ${pack.label}. Change the writing below if that is wrong.`); return void read(shot, 'offline', pack) }
      setError(errorText(e))
    } finally { if (job.current === stop) { setBusy(''); setProgress(null) } }
  }
  const change = (i: number, part: Partial<Block>) => setBlocks(b => b?.map((x, k) => (k === i ? { ...x, ...part } : x)) ?? null)
  async function explain(i: number, code = blocks![i]!.code) {
    const b = blocks![i]!
    setChosen(i); setError('')
    turn.current++; setBusy('')
    if (code === to) return
    const mine = ++turn.current, fresh = () => turn.current === mine
    setBusy('Translating…')
    try {
      const translation = await translate(b.text, sarvamCode(code), sarvamCode(to))
      if (fresh()) setBlocks(all => all?.map((x, k) => (k === i && x.text === b.text ? { ...x, code, translation } : x)) ?? null)
    } catch (e) { if (fresh()) setError(errorText(e)) } finally { if (fresh()) setBusy('') }
  }
  async function sample(id: string, kind: string) {
    const shot = await drawSample(id), pack = OCR_PACKS.find(p => p.id === kind) ?? OCR_PACKS[0]!
    if (!shot) return
    setNote(''); reset(); setLive(false); setPhoto(shot); setScript(pack); void read(shot, mode === 'page' ? 'scene' : mode, pack)
  }
  const now = blocks?.[chosen]
  const height = photo && width ? Math.min(460, width * photo.height / photo.width) : 0, wide = photo && height ? height * photo.width / photo.height : 0
  return <Screen width={1080} title="Scan">
    <Columns side={
      <Card style={{ flexGrow: 1, minHeight: 380 }}>
        {!blocks || !now ? <View style={{ flex: 1, justifyContent: 'center', gap: 8 }}><T kind="heading" color={c.muted}>{busy || 'What it says appears here'}</T><T kind="small">Each sign, label or paragraph gets its own box, language and translation.</T></View> : <>
          <Row style={{ justifyContent: 'space-between' }}><T kind="label">{blocks.length === 1 ? 'Text found' : `Text ${chosen + 1} of ${blocks.length}`}</T><T kind="small">{busy}</T></Row>
          <Row><T kind="heading">{nameOf(now.code) ?? 'Language unclear'}</T>{now.sure !== null && <T kind="small">{now.sure >= .95 ? 'very likely' : `${Math.round(now.sure * 100)}% likely`}</T>}</Row>
          <Field label="Exact words in the photo" value={now.text} multiline maxLength={1000} onChangeText={text => change(chosen, { text, translation: '' })} />
          {!!now.translation && now.code !== to && <><T kind="label">{nameOf(to)}</T><T style={{ fontSize: 20, lineHeight: 30 }}>{now.translation}</T><Player track={speechOf(now.translation, to)} /></>}
          <Row>
            {!now.translation && now.code !== to && nameOf(now.code) && <Button kind="primary" label={`Translate into ${nameOf(to)}`} disabled={!!busy || !now.text.trim()} onPress={() => void explain(chosen)} />}
            {nameOf(now.code) && <Button icon="volume-2" label="Hear the original" onPress={() => void say(now.text, now.code)} />}
            <IconButton icon="copy" label="Copy the words" onPress={() => void copyText(now.text)} />
            <Button icon="repeat" label="Open in Translate" onPress={() => { handOff(now.text.trim(), nameOf(now.code) ? now.code : 'unknown'); router.push('/app/translate') }} />
          </Row>
          {picking === 'fix' ? <LanguagePicker label="What language is this?" value={now.code} onPick={code => { setPicking(''); change(chosen, { code, sure: null, unsure: false }); void explain(chosen, code) }} onClose={() => setPicking('')} /> : <Button kind="plain" label="Wrong language" onPress={() => setPicking('fix')} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />}
          <T kind="small">{by}</T>
        </>}
      </Card>}>
      <Card style={{ flexGrow: 1, minHeight: 380, justifyContent: 'space-between' }}>
        <Row style={{ justifyContent: 'space-between' }}><T kind="label">{live ? 'Point at the words' : photo ? 'Your photo' : 'Photo reader'}</T>{mode !== 'offline' && <Button icon="chevron-down" label={`Into ${nameOf(to)}`} onPress={() => setPicking(picking === 'to' ? '' : 'to')} />}</Row>
        {picking === 'to' && <LanguagePicker label="Translate into" value={to} onPick={l => { turn.current++; if (blocks) setBusy(''); setTo(l); setPicking(''); setBlocks(b => b?.map(x => ({ ...x, translation: '' })) ?? null) }} onClose={() => setPicking('')} />}
        {live ? <Camera onShot={use} onClose={() => setLive(false)} onChoose={() => void pick(false)} /> : photo ? <View key="photo" onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ minHeight: 120, alignItems: 'center' }}>
          {!!height && <View {...{ dataSet: busy && !blocks ? { scan: 'on' } : {} }} style={{ width: wide, height, borderRadius: 10, overflow: 'hidden' }}>
            <Image source={{ uri: photo.uri }} accessibilityLabel="Your photo" style={{ width: wide, height }} />
            {blocks?.map((b, i) => b.box && <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${nameOf(b.code) ?? 'Unclear language'}: ${b.text.slice(0, 60)}`} accessibilityState={{ selected: i === chosen }} onPress={() => setChosen(i)}
              style={{ position: 'absolute', left: b.box[0]! * wide, top: b.box[1]! * height, width: Math.max(14, (b.box[2]! - b.box[0]!) * wide), height: Math.max(14, (b.box[3]! - b.box[1]!) * height), borderWidth: i === chosen ? 3 : 1.5, borderRadius: 4, borderColor: COLORS[i % COLORS.length], backgroundColor: i === chosen ? COLORS[i % COLORS.length] + '26' : 'transparent' }}>
              <View style={{ position: 'absolute', left: -1, top: b.box[1]! * height > 24 ? -22 : 0, backgroundColor: COLORS[i % COLORS.length], paddingHorizontal: 5, borderRadius: 3 }}><T kind="label" lines={1} color="#0B0C10" style={{ fontSize: 12, lineHeight: 18 }}>{i + 1}{i === chosen || blocks.length < 4 ? ` ${nameOf(b.code) ?? '?'}${b.sure !== null && b.sure < .95 ? ` ${Math.round(b.sure * 100)}%` : ''}` : ''}</T></View>
            </Pressable>)}
          </View>}
        </View> : <View style={{ flex: 1, minHeight: 120, alignItems: 'center', justifyContent: 'center' }}><View style={{ gap: 14, alignSelf: 'stretch' }}><T center color={c.muted}>Signs, menus, labels, forms. Several languages in one photo are fine.</T>
          {ocrSupported && <><T kind="small" center>No sign nearby? Try one of these.</T><View style={{ flexDirection: 'row', gap: 8 }}>{SAMPLES.map(s => <Button key={s.id} label={`${s.title}, ${s.about}`} onPress={() => void sample(s.id, s.script)} style={{ flex: 1, minHeight: 64, paddingHorizontal: 8 }} />)}</View></>}</View></View>}
        {!live && <Row style={{ justifyContent: 'center' }}>
          <Button kind={photo ? 'quiet' : 'primary'} icon="camera" label={photo ? 'New photo' : 'Open camera'} disabled={!!busy && !blocks} onPress={() => { if (liveCamera) { reset(); setPhoto(undefined); setLive(true) } else void pick(true) }} />
          <Button icon="image" label="Choose photo" disabled={!!busy && !blocks} onPress={() => void pick(false)} />
          {photo && <><IconButton icon="rotate-cw" label="Turn the photo" onPress={() => void turnPhoto()} /><IconButton icon="trash-2" label="Remove the photo" onPress={() => { reset(); setPhoto(undefined) }} /></>}
        </Row>}
        {photo && !blocks && !live && <Button kind="primary" label={busy || 'Read the photo'} disabled={!!busy} onPress={() => void read()} />}
        {progress !== null && <Bar value={progress} label="Reading progress" />}
        <Note text={note} />
        <Note text={error} bad />
        <Row style={{ justifyContent: 'center' }}>
          {([['scene', 'Signs and scenes'], ['page', 'Full page'], ...(ocrSupported ? [['offline', 'Offline']] : [])] as [typeof mode, string][]).map(([m, l]) => <Button key={m} label={l} selected={mode === m} disabled={!!busy} onPress={() => { setNote(''); reset(); setMode(m) }} />)}
        </Row>
        {mode === 'offline' && picking !== 'script' && <Button icon="chevron-down" label={`Writing: ${script.label}`} disabled={!!busy} onPress={() => setPicking('script')} style={{ alignSelf: 'center' }} />}
        {mode === 'offline' && picking === 'script' && <Chips>{OCR_PACKS.map(p => <Button key={p.id} label={p.label} selected={script.id === p.id} disabled={!!busy} onPress={() => { reset(); setScript(p) }} />)}</Chips>}
        {mode === 'offline' && <Button icon="life-buoy" label="I am unfamiliar with this place" onPress={() => router.push('/app/guide')} style={{ alignSelf: 'center' }} />}
        <T kind="small" center>{mode === 'offline' ? 'Pick the kind of writing. Its files download once, up to 60 MB, and the photo stays here.' : mode === 'page' ? 'Sends a smaller copy to Sarvam Document AI. A page can take a minute.' : 'Sends a smaller copy to Google Gemini, or Sarvam if Gemini is busy.'}</T>
      </Card>
    </Columns>
    {blocks && blocks.length > 1 && <Card>
      <T kind="heading">Everything it found</T>
      {blocks.map((b, i) => <Hold key={i} title={b.text} label={`Select text ${i + 1}`} onPress={() => setChosen(i)} style={{ borderBottomWidth: 1, borderColor: c.line, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: COLORS[i % COLORS.length] }}
        acts={[{ label: 'Hear it', icon: 'volume-2', run: () => void say(b.text, b.code) }, { label: 'Copy', icon: 'copy', run: () => void copyText(b.text) }, { label: 'Translate', icon: 'repeat', run: () => void explain(i) }, { label: 'Not text, remove it', icon: 'x', run: () => { setBlocks(blocks.filter((_, k) => k !== i)); setChosen(0) } }]}>
        <View style={{ paddingVertical: 10 }}><T lines={2}>{b.text}</T><T kind="small" lines={1}>{nameOf(b.code) ?? 'Language unclear'}{b.translation ? ` · ${b.translation}` : ''}</T></View></Hold>)}
    </Card>}
    {!!about && <Card tone="soft"><T kind="label">What the AI thinks the photo shows</T><T>{about}</T><T kind="small">This is a description, not words from the photo.</T></Card>}
  </Screen>
}
