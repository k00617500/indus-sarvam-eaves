import { Drop } from '../../src/features/Drop'
import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { Glyph, type Icon } from '../../src/design/Glyph'
import { identify, sameCode } from '../../src/core/identify'
import { caught } from '../../src/core/daily'
import { dayKey } from '../../src/core/data'
import { whereabouts, withThe, type Whereabouts } from '../../src/core/whereabouts'
import { PhotoView } from '../../src/features/PhotoView'
import { PlaceSetup } from '../../src/features/PlaceSetup'
import { findMe } from '../../src/features/whereAmI'
import { nameOf } from '../../src/core/languages'
import { sarvamCode } from '../../src/core/support'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Chips, Columns, Field, IconButton, Note, Row, Screen, T, Tabs } from '../../src/design/ui'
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
import { scanPage, see, translate, type SeenPlace } from '../../src/providers/sarvam'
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
  /** The full photo, while only a part of it is shown. */
  const [whole, setWhole] = useState<Shot>()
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
  const [drawing, setDrawing] = useState(false)
  /** Several boxes chosen together. */
  const [many, setMany] = useState(false)
  const [picked, setPicked] = useState<number[]>([])
  const [found, setFound] = useState<Whereabouts | null>(null)
  const [setup, setSetup] = useState(false)
  /** Goes up with each new photo or language, so a slow translation never lands on other words. */
  const turn = useRef(0)
  const reset = () => { turn.current++; job.current?.abort(); setBlocks(null); setAbout(''); setBy(''); setChosen(0); setProgress(null); setBusy(''); setError(''); setPicking(''); setDrawing(false); setMany(false); setPicked([]); setFound(null); setSetup(false) }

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
  const use = (shot: Shot) => { setNote(''); reset(); setWhole(undefined); setLive(false); setPhoto(shot); void read(shot) }
  async function turnPhoto() {
    reset()
    const out = await (await ImageManipulator.manipulate(photo!.uri).rotate(90).renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: .92 })
    setPhoto({ uri: out.uri, width: out.width, height: out.height })
  }
  async function read(shot = photo, how = mode, pack = script, part = false) {
    if (!shot) return
    reset()
    const stop = job.current = new AbortController(), gone = () => stop.signal.aborted
    setBusy('Finding text…')
    try {
      let found: Block[], source: string, scene = '', seen: SeenPlace | null = null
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
          found = out.regions.map(r => ({ box: r.box, text: r.text, code: r.code, sure: r.confidence, clear: r.clear, translation: r.translation })); scene = out.about; seen = out.place ?? null
          source = out.by === 'gemini' ? 'Read by Gemini' : 'Read by Sarvam'
        }
      }
      if (gone()) return
      const likely = how === 'offline' ? pack.likely : undefined, checked = (await Promise.all(found.map(settle))).map(b => (likely && !nameOf(b.code) ? { ...b, code: likely, sure: null, unsure: true } : b))
      if (gone()) return
      if (!checked.length) throw new Error('No readable text was found. Move closer, hold the camera straight and use good light.')
      setBlocks(checked); setAbout(scene); setBy(source)
      if (checked.length) app.update(d => ({ days: caught(d.days, dayKey(Date.now())) }))
      if (!part) void conclude(checked, seen, gone)
    } catch (e) {
      if (gone()) return
      // With no service or no connection, the reader on this device takes over by itself.
      const status = (e as { status?: number }).status
      if (how === 'scene' && ocrSupported && (status === 503 || status === 0)) { setMode('offline'); setNote(`Read on this device as ${pack.label}.`); return void read(shot, 'offline', pack, part) }
      setError(errorText(e))
    } finally { if (job.current === stop) { setBusy(''); setProgress(null) } }
  }
  /** What the photo says about where the person is. The strongest answer is a name in the photo, then their position, then the language. */
  async function conclude(list: Block[], seen: SeenPlace | null, gone: () => boolean) {
    const counts = list.reduce((m, b) => (nameOf(b.code) && b.code !== 'en' ? m.set(b.code, (m.get(b.code) ?? 0) + b.text.length) : m), new Map<string, number>())
    const heard = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0], fix = seen ? null : await findMe(false)
    if (gone()) return
    const answer = whereabouts({ seen, fix: fix ?? undefined, heard })
    setFound(answer)
    // A moment to see the boxes first.
    if (answer) setTimeout(() => { if (!gone()) setSetup(true) }, 1500)
  }
  /** Reads only the part the person drew a box around, at full sharpness. */
  async function readArea([x0, y0, x1, y1]: [number, number, number, number]) {
    const from = photo
    if (!from) return
    setDrawing(false)
    const crop = { originX: Math.round(x0 * from.width), originY: Math.round(y0 * from.height), width: Math.max(8, Math.round((x1 - x0) * from.width)), height: Math.max(8, Math.round((y1 - y0) * from.height)) }
    const ctx = ImageManipulator.manipulate(from.uri).crop(crop)
    // Small letters are enlarged, because the reader misses them otherwise.
    if (Math.max(crop.width, crop.height) < 900) ctx.resize(crop.width > crop.height ? { width: 1200 } : { height: 1200 })
    const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: .94 })
    const shot = { uri: out.uri, width: out.width, height: out.height }
    setWhole(whole ?? from); setPhoto(shot); void read(shot, mode === 'page' ? 'scene' : mode, script, true)
  }
  const joined = picked.map(i => blocks?.[i]?.text ?? '').filter(Boolean).join('\n')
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
    setNote(''); reset(); setWhole(undefined); setLive(false); setPhoto(shot); setScript(pack); void read(shot, mode === 'page' ? 'scene' : mode, pack)
  }
  const now = blocks?.[chosen]
  const height = photo && width ? Math.min(520, width * photo.height / photo.width) : 0, wide = photo && height ? height * photo.width / photo.height : 0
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
          {!!height && <PhotoView uri={photo.uri} width={wide} height={height} busy={!!busy && !blocks} drawing={drawing} onArea={box => void readArea(box)} onMark={i => { if (many) setPicked(p => (p.includes(i) ? p.filter(x => x !== i) : [...p, i])); setChosen(i) }}
            marks={(blocks ?? []).map((b, i) => ({ box: b.box, label: `${nameOf(b.code) ?? 'Unclear language'}: ${b.text.slice(0, 60)}`, color: COLORS[i % COLORS.length]!, on: many ? picked.includes(i) : i === chosen, main: i === chosen,
              tag: `${i + 1}${i === chosen || blocks!.length < 4 ? ` ${nameOf(b.code) ?? '?'}${b.sure !== null && b.sure < .95 ? ` ${Math.round(b.sure * 100)}%` : ''}` : ''}` }))} />}
          {!busy && <View accessibilityRole="toolbar" accessibilityLabel="Photo tools" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12, padding: 5, borderRadius: 28, backgroundColor: c.pane, borderWidth: 1, borderColor: c.rim }}>
            {([['crop', drawing ? 'Drag over the words' : 'Select an area', () => { setDrawing(!drawing); setMany(false) }, drawing], ...(!!blocks && blocks.filter(b => b.box).length > 1 ? [['check-square', many ? `${picked.length} selected` : 'Select several', () => { setMany(!many); setPicked([]); setDrawing(false) }, many]] : []),
              ['rotate-cw', 'Turn the photo', () => void turnPhoto(), false], ...(whole ? [['maximize', 'Whole photo', () => { const w = whole; reset(); setWhole(undefined); setPhoto(w); void read(w) }, false]] : []), ['trash-2', 'Remove the photo', () => { reset(); setWhole(undefined); setPhoto(undefined) }, false]] as [Icon, string, () => void, boolean][])
              .map(([icon, label, run, on]) => <Pressable key={icon} accessibilityRole="button" accessibilityLabel={label} aria-pressed={on} onPress={run} style={({ pressed }) => ({ minWidth: 48, height: 46, paddingHorizontal: 12, borderRadius: 23, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : 'transparent', opacity: pressed ? .7 : 1 })}>
                <Glyph name={icon} size={19} color={on ? c.bg : c.ink} />{on && <T kind="label" color={c.bg}>{label}</T>}</Pressable>)}
          </View>}
          {many && picked.length > 0 && <Row style={{ justifyContent: 'center', marginTop: 8 }}>
            <Button icon="copy" label="Copy" onPress={() => void copyText(joined)} /><Button icon="repeat" label="Translate together" onPress={() => { const code = blocks![picked[0]!]!.code; handOff(joined.slice(0, 1000), nameOf(code) ? code : 'unknown'); router.push('/app/translate') }} /></Row>}
        </View> : <View style={{ flex: 1, minHeight: 120, alignItems: 'center', justifyContent: 'center' }}><View style={{ gap: 14, alignSelf: 'stretch' }}><Drop label="Scan a photo" pick={()=>void pick(false)} photo={use} warn={setError} disabled={!!busy} />
          {ocrSupported && <><T kind="small" center>No sign nearby? Try one of these.</T><View style={{ flexDirection: 'row', gap: 8 }}>{SAMPLES.map(s => <Button key={s.id} label={`${s.title}, ${s.about}`} onPress={() => void sample(s.id, s.script)} style={{ flex: 1, minHeight: 64, paddingHorizontal: 8 }} />)}</View></>}</View></View>}
        {!live && <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button kind={photo ? 'quiet' : 'primary'} icon="camera" label={photo ? 'New photo' : 'Open camera'} disabled={!!busy && !blocks} onPress={() => { if (liveCamera) { reset(); setWhole(undefined); setPhoto(undefined); setLive(true) } else void pick(true) }} style={{ flex: 1, minHeight: 52, borderRadius: 26, paddingHorizontal: 8 }} />
          <Button icon="image" label="Choose photo" disabled={!!busy && !blocks} onPress={() => void pick(false)} style={{ flex: 1, minHeight: 52, borderRadius: 26, paddingHorizontal: 8 }} />
        </View>}
        {photo && !blocks && !live && <Button kind="primary" label={busy || 'Read the photo'} disabled={!!busy} onPress={() => void read()} />}
        {progress !== null && <Bar value={progress} label="Reading progress" />}
        <Note text={note} />
        <Note text={error} bad />
        <View style={{ alignItems: 'center' }}><Tabs label="How to read it" options={[['scene', 'Signs and scenes'], ['page', 'Full page'], ...(ocrSupported ? [['offline', 'Offline'] as const] : [])]} value={mode} onChange={m => { if (busy) return; setNote(''); reset(); setMode(m) }} /></View>
        {mode === 'offline' && picking !== 'script' && <Button icon="chevron-down" label={`Writing: ${script.label}`} disabled={!!busy} onPress={() => setPicking('script')} style={{ alignSelf: 'center' }} />}
        {mode === 'offline' && picking === 'script' && <Chips>{OCR_PACKS.map(p => <Button key={p.id} label={p.label} selected={script.id === p.id} disabled={!!busy} onPress={() => { reset(); setScript(p) }} />)}</Chips>}
        {mode === 'offline' && <Button icon="life-buoy" label="I am unfamiliar with this place" onPress={() => router.push('/app/guide')} style={{ alignSelf: 'center' }} />}
        <T kind="small" center>{mode === 'offline' ? 'Pick the kind of writing. Its files download once, up to 60 MB, and the photo stays here.' : mode === 'page' ? 'Sends a smaller copy to Sarvam Document AI. A page can take a minute.' : 'Sends a smaller copy to Sarvam, or to Gemini when Sarvam cannot read it.'}</T>
      </Card>
    </Columns>
    {blocks && blocks.length > 1 && <Card>
      <T kind="heading">Everything it found</T>
      {blocks.map((b, i) => <Hold key={i} title={b.text} label={`Select text ${i + 1}`} onPress={() => setChosen(i)} style={{ borderBottomWidth: 1, borderColor: c.line, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: COLORS[i % COLORS.length] }}
        acts={[{ label: 'Hear it', icon: 'volume-2', run: () => void say(b.text, b.code) }, { label: 'Copy', icon: 'copy', run: () => void copyText(b.text) }, { label: 'Translate', icon: 'repeat', run: () => void explain(i) }, { label: 'Not text, remove it', icon: 'x', run: () => { setBlocks(blocks.filter((_, k) => k !== i)); setChosen(0) } }]}>
        <View style={{ paddingVertical: 10 }}><T lines={2}>{b.text}</T><T kind="small" lines={1}>{nameOf(b.code) ?? 'Language unclear'}{b.translation ? ` · ${b.translation}` : ''}</T></View></Hold>)}
    </Card>}
    {(!!about || found) && <Card tone="soft"><T kind="label">What this photo shows</T>{!!about && <T>{about}</T>}{found && <Row><Button kind="primary" icon="map-pin" label={`Set up Eaves for ${withThe(found.place)}`} onPress={() => setSetup(true)} /></Row>}</Card>}
    {found && setup && <PlaceSetup found={found} onClose={() => setSetup(false)} />}
  </Screen>
}
