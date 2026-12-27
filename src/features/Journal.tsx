import { Drop } from './Drop'
import { Tabs } from '../design/Tabs'
import { nameOf } from '../core/languages'
import * as Picker from 'expo-image-picker'
import * as Documents from 'expo-document-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useEffect, useState } from 'react'
import { Image, Text, View } from 'react-native'
import { pinLabel, type Point } from '../core/map'
import { useTheme } from '../design/theme'
import { Avatar } from './Avatar'
import { SearchBar } from './SearchBar'
import { clearDraft, peekPost, postText, readPost, tagsIn, type Post } from '../core/posts'
import { LANGUAGES } from '../core/places'
import { Button, Card, Field, Note, Row, T } from '../design/ui'
import { exportPost, readFile } from '../platform/postFile'
import { copyText } from '../platform/share'
import { loadPosts, savePosts } from '../platform/storage'
import { useApp } from '../state'
import { PinMap } from './PinMap'

/** #tags and @mentions stand out and can be tapped to filter. */
function Rich({ text, onTag }: { text: string; onTag?: (t: string) => void }) {
  const c = useTheme()
  return <T>{text.split(/([#@][\p{L}\p{M}\p{N}_]+)/u).map((part, i) => /^[#@]./u.test(part)
    ? <Text key={i} accessibilityRole="link" onPress={() => onTag?.(part.toLowerCase())} style={{ color: c.accent }}>{part}</Text> : part)}</T>
}

function PostView({ item, onTag, avatar }: { item: Post; onTag?: (t: string) => void; avatar?: string }) {
  return <View style={{ gap: 8 }}>
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Avatar uri={avatar} animal={useApp().data.profile.animal} name={item.by ?? 'You'} size={40} />
      <View style={{ flex: 1 }}>
        <T kind="strong">{item.by ?? 'You'}</T>
        <T kind="small">{new Date(item.at).toLocaleString()}{item.pin ? ' · ' + pinLabel(item.pin) : ''}</T>
      </View>
    </View>
    {!!item.caption && <Rich text={item.caption} onTag={onTag} />}
    {item.photo && <Image accessibilityLabel="Post photo" source={{ uri: item.photo }} resizeMode="contain" style={{ width: '100%', height: 260, borderRadius: 16 }} />}
    {!!item.phrase && <><T kind="label">{item.language}</T><T kind="script">{item.phrase}</T></>}
  </View>
}

export function Journal() {
  const app = useApp()
  const [draft] = useState(peekPost)
  const [posts, setPosts] = useState<Post[]>([])
  const [pin, setPin] = useState<Point | undefined>(draft?.pin)
  const [photo, setPhoto] = useState<string>()
  const [caption, setCaption] = useState('')
  const [phrase, setPhrase] = useState(draft?.phrase ?? '')
  const [language, setLanguage] = useState(draft?.language ?? '')
  const [incoming, setIncoming] = useState<Post>()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(true)
  const [remove, setRemove] = useState<number>()
  const latest = app.data.history[0]
  const { name, handle, avatar } = app.data.profile
  const me = (handle ? '@' + handle.replace(/^@/, '') : name).slice(0, 60)
  const [query, setQuery] = useState('')
  const [replying, setReplying] = useState<number>()
  const [reply, setReply] = useState('')
  const shown = posts.filter(p => !query.trim() || [p.by, p.caption, p.phrase, p.language, ...(p.replies ?? []).map(r => r.text)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const tags = tagsIn(posts.flatMap(p => [p.caption, ...(p.replies ?? []).map(r => r.text)])).slice(0, 8)
  const change = (item: Post, patch: Partial<Post>, message = '') => update(posts.map(p => (p === item ? { ...p, ...patch } : p)), message)
  useEffect(() => {
    clearDraft()
    void loadPosts().then(raw => {
      const rows: unknown = JSON.parse(raw ?? '[]')
      if (!Array.isArray(rows)) throw Error()
      // One bad row must not lock the whole timeline.
      setPosts(rows.map(readPost).filter(p => !!p))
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
  async function choosePhoto(drop?:{uri:string;width:number;height:number;fileSize?:number}) {
    setBusy(true)
    try {
      let a=drop
      if(!a){
        const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], exif: false })
        if(result.canceled)return
        a=result.assets[0]!
      }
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
  async function importPost(drop?:Blob) {
    try {
      if(drop && drop.size>520000)throw Error()
      const result = drop ? null : await Documents.getDocumentAsync({ type: 'application/json', base64: false })
      if (result?.canceled) return
      const item = readPost(JSON.parse(result ? await readFile(result.assets[0]!) : await drop!.text()))
      if (!item) throw Error()
      setIncoming(item); setNote('')
    } catch { setNote('Choose a valid Eaves post file under 520 KB.') }
  }
  const post = async () => {
    const item = readPost({ at: Date.now(), caption: caption.trim(), phrase: phrase.trim(), language: phrase.trim() ? language : '', pin, photo, by: me || undefined })
    if (!item) return setNote('Add a caption or phrase and check your photo.')
    if (await update([item, ...posts], 'Saved on this device.')) {
      setPin(undefined); setCaption(''); setPhrase(''); setLanguage(''); setPhoto(undefined)
    }
  }
  const [map, setMap] = useState(false)
  const [part, setPart] = useState<'mine' | 'new'>(draft ? 'new' : 'mine')
  return <>
    <Tabs label="post sections" tabs={[['mine', `Your posts (${posts.length})`], ['new', 'New post']] as const} open={part} onOpen={setPart} />
    {part === 'new' && <><Note text={note} /><Card>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Avatar uri={avatar} animal={app.data.profile.animal} name={me || 'You'} size={40} /><T kind="strong">{me || 'You'}</T></View>
      <Field label="What is new?" multiline maxLength={500} value={caption} onChangeText={setCaption} placeholder="What did you learn today? Use #tags and @mentions" />
      {photo && <Image accessibilityLabel="Selected photo" source={{uri:photo}} style={{ width:'100%', height:200 }} resizeMode="contain" />}
      <Row>
        {photo ? <Button icon="image" disabled={busy} label="Remove photo" onPress={()=>setPhoto(undefined)} /> : <Drop label="Add photo" disabled={busy} pick={()=>void choosePhoto()} photo={choosePhoto} warn={setNote} compact />}
        {latest && !phrase && <Button label="Add last translation" icon="repeat" onPress={() => { setPhrase(latest.native.slice(0,1000)); setLanguage(nameOf(latest.lang) ?? latest.lang) }} />}
      </Row>
      <Field label="Translation (optional)" value={phrase} maxLength={1000} onChangeText={setPhrase} placeholder="A phrase in any language" />
      {!!phrase && <Field label="Language" value={language} maxLength={100} onChangeText={setLanguage} />}
      <Button icon="map-pin" label={map ? 'Close map' : pin ? 'Change pin' : 'Pin my place'} onPress={() => setMap(!map)} />
      {map && <PinMap pin={pin} onPin={setPin} />}
      {pin && <T kind="small">Includes the approximate pin at {pinLabel(pin)}.</T>}
      <Button kind="primary" label="Post" disabled={busy || !(caption.trim() || phrase.trim())} onPress={() => void post()} />
      <T kind="small">Private until you share. A post file contains the photo, text and optional pin shown. Anyone with the file can open it in Eaves.</T>
    </Card></>}
    {part === 'mine' && <>
    <Row style={{justifyContent:'space-between'}}><T kind="heading">Your posts</T>
      <Drop compact label="Open post file" disabled={busy} pick={()=>void importPost()} warn={setNote} file={importPost} /></Row>
    {posts.length > 1 && <SearchBar label="Search threads" value={query} onChange={setQuery} placeholder="Words, #tags or @people" />}
    {tags.length > 0 && <Row>{tags.map(t => <Button key={t} label={t} selected={query === t} onPress={() => setQuery(query === t ? '' : t)} />)}</Row>}
    <Note text={note} />
    {incoming && <Card tone="soft">
      <T kind="label">Shared post preview</T><PostView item={incoming} />
      <Row><Button label="Add to timeline" onPress={async () => { if (await update([{...incoming, at:Date.now(), liked: undefined, reposted: undefined, replies: undefined},...posts],'Added to this device.')) setIncoming(undefined) }} disabled={busy} />
      <Button label="Dismiss" onPress={() => setIncoming(undefined)} /></Row>
    </Card>}
    {!posts.length && !busy && <T kind="small">Your first post will appear here. Open a shared Eaves post file to add it to your timeline.</T>}
    {shown.map(item => <Card key={item.at}>
      {item.reposted && <T kind="small">↻ You reposted this</T>}
      <PostView item={item} onTag={setQuery} avatar={item.by === (me || undefined) ? avatar : undefined} />
      {item.replies?.map(r => <View key={r.at} style={{ flexDirection: 'row', gap: 10, paddingLeft: 8 }}>
        <Avatar uri={avatar} animal={app.data.profile.animal} name={me || 'You'} size={28} /><View style={{ flex: 1 }}><Rich text={r.text} onTag={setQuery} /></View>
      </View>)}
      <Row>
        <Button kind="plain" icon="heart" label={item.liked ? 'Liked' : 'Like'} selected={item.liked} disabled={busy} onPress={() => void change(item, { liked: !item.liked })} />
        <Button kind="plain" icon="message-circle" label={item.replies?.length ? `Reply · ${item.replies.length}` : 'Reply'} onPress={() => { setReplying(replying === item.at ? undefined : item.at); setReply('') }} />
        <Button kind="plain" icon="repeat" label={item.reposted ? 'Undo repost' : 'Repost'} disabled={busy} onPress={() => void change(item, { reposted: !item.reposted })} />
        <View testID="story-actions" style={{flexDirection:'row'}}>
        <Button icon="share" kind="primary" label="Share" onPress={() => void exportPost(JSON.stringify({ ...item, replies: undefined, liked: undefined, reposted: undefined })).catch(() => setNote('Sharing was canceled or unavailable.'))} />
        <Button kind="plain" icon="copy" label="Copy" onPress={() => void copyText(postText(item)).then(() => setNote('Copied.'), () => setNote('Could not copy the text.'))} />
        </View>
        <Button kind="plain" icon="trash-2" disabled={busy} label={remove === item.at ? 'Confirm delete' : 'Delete'} onPress={() => remove === item.at ? void update(posts.filter(p => p !== item),'Post removed.') : setRemove(item.at)} />
      </Row>
      {replying === item.at && <>
        <Field label="Your reply" value={reply} maxLength={500} onChangeText={setReply} />
        <Button kind="primary" label="Reply" disabled={busy || !reply.trim()} onPress={() => void change(item, { replies: [...(item.replies ?? []), { at: Date.now(), text: reply.trim() }].slice(-100) }).then(ok => { if (ok) { setReply(''); setReplying(undefined) } })} />
      </>}
    </Card>)}
    </>}
  </>
}
