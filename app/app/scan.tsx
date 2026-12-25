import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Image, View } from 'react-native'
import { isLang, LANGUAGES, type Lang } from '../../src/core/places'
import { detectScript } from '../../src/core/script'
import { Bar, Button, Card, Check, Columns, Field, Note, Row, Screen, T } from '../../src/design/ui'
import { handOff } from '../../src/features/handoff'
import { errorText } from '../../src/features/useSay'
import { OCR_PACKS, ocrSupported, readText, rotate } from '../../src/platform/ocr'
import { scanImage, scanPage } from '../../src/providers/sarvam'
import { act } from '../../src/motion/fx'
import { SignalArt } from '../../src/motion/SignalArt'

export default function Scan() {
  const router = useRouter()
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset>()
  const [turns, setTurns] = useState(0)
  const [offline, setOffline] = useState(false)
  const [script, setScript] = useState<Lang>('en')
  /** A page goes to Document AI, which keeps the reading order of menus and forms. */
  const [page, setPage] = useState(false)
  const [text, setText] = useState('')
  const [language, setLanguage] = useState<Lang>()
  const [progress, setProgress] = useState<number | null>(null)
  const [hint, setHint] = useState('')
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')
  const abort = useRef<AbortController | null>(null)
  const busy = progress !== null
  useEffect(() => () => abort.current?.abort(), [])
  function reset() {
    abort.current?.abort()
    setProgress(null); setText(''); setLanguage(undefined); setVerified(false); setHint(''); setError('')
  }

  async function pick(camera: boolean) {
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setError('Camera access was blocked. Choose a photo instead.')
      const select = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync
      const out = await select({ quality: .94 })
      if (out.canceled || !out.assets[0]) return
      if ((out.assets[0].fileSize ?? 0) > 15000000) return setError('Choose a photo smaller than 15 MB.')
      reset(); setAsset(out.assets[0]); setTurns(0)
    } catch { setError('Could not open that picture.') }
  }

  async function read() {
    if (!asset || busy) return
    reset()
    const control = new AbortController()
    abort.current = control
    setProgress(0)
    try {
      if (offline) {
        const pack = script === 'en' ? 'eng' : OCR_PACKS[script]!.file
        const out = await readText(await rotate(asset.uri, turns), pack, p => { if (!control.signal.aborted) setProgress(p) }, control.signal)
        if (control.signal.aborted) return
        if (!out.text || out.confidence < .65) throw Error('Too little clear text. Crop tightly around the sign or try Read with AI.')
        setText(out.text.slice(0,500)); setLanguage(script)
        setHint('Offline reading · ' + LANGUAGES[script] + ' chosen by you. Compare each line with the photo.')
      } else {
        const ctx = ImageManipulator.manipulate(asset.uri)
        if (Math.max(asset.width,asset.height)>1500) ctx.resize(asset.width > asset.height ? {width:1500} : {height:1500})
        if (turns) ctx.rotate(turns * 90)
        const jpeg = await (await ctx.renderAsync()).saveAsync({format:SaveFormat.JPEG,compress:.85,base64:true})
        if (!jpeg.base64 || jpeg.base64.length > 1899900) throw Error('Crop the photo around the words and try again.')
        if (control.signal.aborted) return
        const out = await (page ? scanPage : scanImage)('data:image/jpeg;base64,'+jpeg.base64)
        if (control.signal.aborted) return
        if (typeof out.text !== 'string' || !out.text.trim() || out.clear !== true) throw Error('The words are unclear. Take a closer, straighter photo in good light.')
        const iso = String(out.language).split('-')[0]!.toLowerCase()
        const code = iso === 'or' ? 'od-IN' : iso === 'fil' ? 'tl' : isLang(iso) ? iso : iso+'-IN'
        const found = detectScript(out.text)
        const known = isLang(code) && (!found?.langs.length || found.langs.includes(code))
        setText(out.text.slice(0,1000)); setLanguage(known ? code : undefined)
        setHint((known ? 'Likely '+LANGUAGES[code] : 'Language unclear. Choose the source in Translate.')+(out.by === 'gemini' ? ' · Read by Gemini, because Sarvam did not answer' : '')+' · Check the AI reading against the photo.')
      }
    } catch (e) { if (!control.signal.aborted) setError(errorText(e)) }
    finally { if (abort.current === control) setProgress(null) }
  }
  return <Screen width={1080} title="Scan">
    <Columns side={
    <Card style={{ flexGrow: 1 }}>
      <Field label="Text to translate" placeholder="Read a photo or type the words" value={text} editable={!busy} onChangeText={v=>{setText(v);setVerified(false)}} multiline maxLength={1000} />
      {hint && <><T kind="small">{hint}</T><Check label="I checked the text against the photo" checked={verified} onPress={()=>setVerified(!verified)} /></>}
      <Button icon="repeat" label="Translate this" disabled={busy || !text.trim() || (!!hint && !verified)} onPress={()=>{handOff(text.trim(), language ?? 'unknown'); router.push('/app/translate')}} />
    </Card>
    }>
    <Card tone="violet" style={{ paddingVertical: 30, flexGrow: 1, minHeight: 330, justifyContent: 'space-between' }}>
      {asset ? <Image source={{uri:asset.uri}} accessibilityLabel="Photo to read" resizeMode="contain" style={{width:'100%', height:220,transform:[{rotate:turns*90+'deg'}]}} />
        : <SignalArt scan width={210} />}
      <Row style={{justifyContent:'center'}}>
        {!asset ? <>
          <Button kind="primary" icon="camera" label="Take photo" onPress={()=>pick(true)} />
          <Button icon="image" label="Choose photo" onPress={()=>pick(false)} />
        </> : <>
          <Button icon="rotate-cw" label="Rotate" disabled={busy} onPress={()=>{reset();setTurns((turns+1)%4)}} />
          <Button icon="trash" label="Remove photo" disabled={busy} onPress={()=>{reset();setAsset(undefined)}} />
        </>}
      </Row>
      {!offline && <View {...act('hop')} style={{flexDirection:'row',gap:8,justifyContent:'center'}}>
        <Button label="Sign" selected={!page} disabled={busy} onPress={()=>{reset();setPage(false)}} />
        <Button label="Menu, form or page" selected={page} disabled={busy} onPress={()=>{reset();setPage(true)}} />
      </View>}
      {asset && ocrSupported && <Check label="Use offline reader" checked={offline} onPress={()=>{if (!busy) {reset();setOffline(!offline)}}} />}
      {asset && offline && <Row>{(['en', ...Object.keys(OCR_PACKS)] as Lang[]).map(k =>
        <Button key={k} label={LANGUAGES[k]} selected={script===k} disabled={busy} onPress={()=>{reset();setScript(k)}} />)}</Row>}
      <T kind="small" center>{offline ? 'Select the printed language. Its files download once. The photo stays here.' : page ? 'Sends a resized photo to Sarvam Document AI. A full page can take up to a minute.' : 'Sends a resized photo to Sarvam to read the words and name the language.'}</T>
      {asset && <Button kind="primary" label={busy?'Reading…':offline?'Read offline':'Read with AI'} disabled={busy} onPress={read} />}
      {busy && offline && <Bar value={progress!} label="Reading progress" />}
      <Note text={error} bad />
    </Card>
    </Columns>
  </Screen>
}
