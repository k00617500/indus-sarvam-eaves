import * as Picker from 'expo-image-picker'
import * as Documents from 'expo-document-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useEffect, useState } from 'react'
import { Image, Platform, View } from 'react-native'
import { pinLabel, type Point } from '../core/map'
import { clearDraft, peekPost, postText, readPost, type Post } from '../core/posts'
import { LANGUAGES } from '../core/places'
import { Button, Card, Field, Note, Row, T } from '../design/ui'
import { exportPost, readFile } from '../platform/postFile'
import { copyText } from '../platform/share'
import { loadPosts, savePosts } from '../platform/storage'
import { useApp } from '../state'
import { PinMap } from './PinMap'

function PostView({ item }: { item: Post }) {
  return <View style={{ gap: 8 }}>
    <T kind="small">{new Date(item.at).toLocaleString()}{item.pin ? ' · ' + pinLabel(item.pin) : ''}</T>
    {item.photo && <Image accessibilityLabel="Post photo" source={{ uri: item.photo }} resizeMode="contain" style={{ width: '100%', height: 240, borderRadius: 16 }} />}
    {!!item.caption && <T>{item.caption}</T>}
    {!!item.phrase && <><T kind="label">{item.language}</T><T kind="script">{item.phrase}</T></>}
  </View>
}

export function Journal() {
  const app = useApp()
  const [draft] = useState(peekPost)
  const [posts, setPosts] = useState<Post[]>([])
  const [pin, setPin] = useState<Point>()
  const [photo, setPhoto] = useState<string>()
  const [caption, setCaption] = useState('')
  const [phrase, setPhrase] = useState(draft?.phrase ?? '')
  const [language, setLanguage] = useState(draft?.language ?? '')
  const [incoming, setIncoming] = useState<Post>()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(true)
  const [remove, setRemove] = useState<number>()
  const latest = app.data.history[0]
  useEffect(() => {
    clearDraft()
    void loadPosts().then(raw => {
      const rows: unknown = JSON.parse(raw ?? '[]')
      if (!Array.isArray(rows) || !rows.every(readPost)) throw Error()
      setPosts(rows.map(p => readPost(p)!))
      setBusy(false)
    }).catch(() => setNote('Your posts could not be loaded. They were left unchanged.'))
  }, [])
  async function update(next: Post[], message: string) {
    setBusy(true)
    try {
      await savePosts(JSON.stringify(next))
      setPosts(next); setNote(message); return true
    } catch { setNote('Could not save changes. Check device storage.'); return false }
    finally { setBusy(false) }
  }
  async function choosePhoto() {
    setBusy(true)
    try {
      const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], exif: false })
      if (result.canceled) return
      const a = result.assets[0]!
      if ((a.fileSize ?? 0) > 15000000) throw Error()
      const context = ImageManipulator.manipulate(a.uri)
      if (Math.max(a.width,a.height) > 850) context.resize(a.width > a.height ? { width: 850 } : { height: 850 })
      const image = await context.renderAsync()
      const resultImage = await image.saveAsync({ format: SaveFormat.JPEG, compress: .72, base64: true })
      if (!resultImage.base64 || resultImage.base64.length > 499970) throw Error()
      setPhoto('data:image/jpeg;base64,' + resultImage.base64)
      setNote('')
    } catch { setNote('Could not prepare that photo. Try a smaller image.') }
    finally { setBusy(false) }
  }
  async function importPost() {
    try {
      const result = await Documents.getDocumentAsync({ type: 'application/json', base64: false })
      if (result.canceled) return
      const item = readPost(JSON.parse(await readFile(result.assets[0]!)))
      if (!item) throw Error()
      setIncoming(item); setNote('')
    } catch { setNote('Choose a valid Eaves post file under 520 KB.') }
  }
  const post = async () => {
    const item = readPost({ at: Date.now(), caption: caption.trim(), phrase: phrase.trim(), language: phrase.trim() ? language : '', pin, photo })
    if (!item) return setNote('Add a caption or phrase and check your photo.')
    if (await update([item, ...posts], 'Saved on this device.')) {
      setPin(undefined); setCaption(''); setPhrase(''); setLanguage(''); setPhoto(undefined)
    }
  }
  return <>
    <Card><PinMap pin={pin} onPin={setPin} /></Card>
    <Card>
      <T kind="heading">New post</T>
      <Field label="Caption" multiline maxLength={500} value={caption} onChangeText={setCaption} placeholder="What did you learn today?" />
      {photo && <Image accessibilityLabel="Selected photo" source={{uri:photo}} style={{ width:'100%', height:200 }} resizeMode="contain" />}
      <Row>
        <Button icon="image" disabled={busy} label={photo ? 'Remove photo' : 'Add photo'} onPress={() => photo ? setPhoto(undefined) : void choosePhoto()} />
        {latest && !phrase && <Button label="Add last translation" icon="repeat" onPress={() => { setPhrase(latest.native.slice(0,1000)); setLanguage(LANGUAGES[latest.lang]) }} />}
      </Row>
      <Field label="Translation (optional)" value={phrase} maxLength={1000} onChangeText={setPhrase} placeholder="A phrase in any language" />
      {!!phrase && <Field label="Language" value={language} maxLength={100} onChangeText={setLanguage} />}
      {pin && <T kind="small">Includes the approximate pin at {pinLabel(pin)}.</T>}
      <Button kind="primary" label="Post to my timeline" disabled={busy || !(caption.trim() || phrase.trim())} onPress={() => void post()} />
      <T kind="small">Private until you share. A post file contains the photo, text and optional pin shown. Anyone with the file can open it in Eaves.</T>
    </Card>
    <Row style={{justifyContent:'space-between'}}><T kind="heading">My timeline</T>
      <Button icon="upload" label="Open post file" disabled={busy} onPress={() => void importPost()} /></Row>
    <Note text={note} />
    {incoming && <Card tone="soft">
      <T kind="label">Shared post preview</T><PostView item={incoming} />
      <Row><Button label="Add to timeline" onPress={async () => { if (await update([{...incoming, at:Date.now()},...posts],'Added to this device.')) setIncoming(undefined) }} disabled={busy} />
      <Button label="Dismiss" onPress={() => setIncoming(undefined)} /></Row>
    </Card>}
    {!posts.length && !busy && <T kind="small">Your first post will appear here. Open a shared Eaves post file to add it to your timeline.</T>}
    {posts.map(item => <Card key={item.at}>
      <PostView item={item} />
      <Row>
        <Button icon="share" label={Platform.OS === 'web' ? 'Save post file' : 'Share post file'} onPress={() => void exportPost(JSON.stringify(item)).catch(() => setNote('Sharing was canceled or unavailable.'))} />
        <Button icon="copy" label={Platform.OS === 'web' ? 'Copy text' : 'Share text'} onPress={() => void copyText(postText(item)).then(() => setNote('Text copied or shared.'), () => setNote('Could not share the text.'))} />
        <Button icon="trash-2" kind="danger" disabled={busy} label={remove === item.at ? 'Confirm delete' : 'Delete'} onPress={() => remove === item.at ? void update(posts.filter(p => p !== item),'Post removed.') : setRemove(item.at)} />
      </Row>
    </Card>)}
  </>
}
