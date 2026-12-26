import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import { AppState, Platform, Pressable, ScrollView, TextInput, View } from 'react-native'
import { unkind, WHY_UNKIND } from '../../worker/kind'
import { ROOMS, type TalkAction } from '../../worker/talk'
import { FIRST_ANIMAL } from '../core/animals'
import { sans, useTheme } from '../design/theme'
import { Button, Card, Check, Chips, Field, IconButton, Note, Row, T } from '../design/ui'
import { play } from '../platform/sound'
import { act, newSecret } from '../providers/social'
import { rooms, type RoomsView } from '../providers/talk'
import { useApp } from '../state'
import { Avatar } from './Avatar'
import { handleFrom } from './ProfileFields'
import { translateLine } from './translateLine'

const clock = (at: number) => { const d = new Date(at); return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) }

/** The open server: anyone can read, and anyone 13 or older with a handle can write. */
export function Rooms() {
  const app = useApp()
  const c = useTheme()
  const { account, handle, animal } = app.data.profile
  const [view, setView] = useState<RoomsView>()
  const [room, setRoom] = useState<string>(ROOMS[0][0])
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState(handle || handleFrom(app.data.profile.name))
  const [old, setOld] = useState(false)
  const [picked, setPicked] = useState('')
  const [sure, setSure] = useState('')
  const [meaning, setMeaning] = useState<Record<string, string>>({})
  const end = useRef<ComponentRef<typeof ScrollView>>(null)
  const lines = view?.rooms.find(r => r.id === room)?.lines ?? []

  const load = useCallback(() => { rooms(account).then(v => { setView(v); setNote('') }, e => setNote((e as Error).message)) }, [account])
  useEffect(load, [load])
  // Looks for new messages only while the page is on screen.
  useEffect(() => {
    const seen = () => (Platform.OS === 'web' ? document.visibilityState === 'visible' : AppState.currentState === 'active')
    const t = setInterval(() => { if (seen()) load() }, 30_000)
    return () => clearInterval(t)
  }, [load])
  useEffect(() => { if (lines.length) setTimeout(() => end.current?.scrollToEnd({ animated: false }), 60) }, [room, lines.length])

  async function send(a: TalkAction, done = '') {
    if (!account) return false
    setBusy(true); setNote('')
    try { setView(await rooms(account, a)); setNote(done); return true } catch (e) { setNote((e as Error).message); return false } finally { setBusy(false) }
  }
  async function join() {
    const who = name.trim().replace(/^@/, ''), secret = account || newSecret()
    if (who.length < 2) return setNote('Choose a public handle first.')
    setBusy(true); setNote('')
    try {
      if (!account) app.update(d => ({ profile: { ...d.profile, account: secret } }))
      await act(secret, { type: 'hello', handle: who, animal: animal ?? FIRST_ANIMAL })
      app.update(d => ({ profile: { ...d.profile, account: secret, handle: who } }))
      await rooms(secret, { type: 'join', adult: true })
      setView(await rooms(secret)); play('done')
    } catch (e) { setNote((e as Error).message) } finally { setBusy(false) }
  }
  const say = () => {
    const line = text.trim(), bad = line && unkind(line)
    if (!line || busy) return
    // Told here first, so an honest slip does not count against anyone.
    if (bad) return setNote(WHY_UNKIND[bad])
    void send({ type: 'post', room, text: line }).then(ok => { if (ok) setText('') })
  }
  const bad = !!note && !/^(Reported|Blocked)/.test(note)
  return <>
    <Chips>{ROOMS.map(([id, label]) => <Button key={id} icon="hash" label={label} selected={room === id} onPress={() => { setRoom(id); setPicked(''); setSure('') }} />)}</Chips>
    <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
      <ScrollView ref={end} style={{ height: 420 }} contentContainerStyle={{ padding: 14, gap: 12, flexGrow: 1, justifyContent: 'flex-end' }}>
        {!view && !note && <T kind="small" center>Loading…</T>}
        {view && !lines.length && <T kind="small" center>Nobody has written here yet. Be the first.</T>}
        {lines.map(l => <View key={l.id} style={{ flexDirection: l.mine ? 'row-reverse' : 'row', gap: 10, alignItems: 'flex-end' }}>
          {!l.mine && <Avatar animal={l.face} name={l.handle} size={34} />}
          <View style={{ flexShrink: 1, maxWidth: '82%', alignItems: l.mine ? 'flex-end' : 'flex-start', gap: 4 }}>
            {!l.mine && <T kind="small">@{l.handle}</T>}
            <Pressable accessibilityRole="button" accessibilityLabel={`${l.mine ? 'You' : l.handle}: ${l.text}`} accessibilityHint="Shows translate and safety choices" onPress={() => { setPicked(picked === l.id ? '' : l.id); setSure('') }} style={{ paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, backgroundColor: l.mine ? '#22577A' : c.pane, borderWidth: l.mine ? 0 : 1, borderColor: c.rim }}>
              <T>{l.text}</T>{!!meaning[l.id] && <T kind="small" style={{ marginTop: 4 }}>{meaning[l.id]}</T>}</Pressable>
            {picked === l.id && <Row style={{ gap: 4 }}><T kind="small">{clock(l.at)}</T>
              <Button kind="plain" icon="repeat" label="Translate" onPress={() => { setMeaning(m => ({ ...m, [l.id]: 'Translating…' })); void translateLine(l.text).then(t => setMeaning(m => ({ ...m, [l.id]: t })), e => setMeaning(m => ({ ...m, [l.id]: (e as Error).message }))) }} />
              {l.mine ? <Button kind="plain" icon="trash-2" label="Delete" onPress={() => void send({ type: 'unpost', room, id: l.id })} />
                : view?.joined && <><Button kind="plain" icon="flag" label={sure === 'flag' ? 'Tap again to report' : 'Report'} onPress={() => { if (sure !== 'flag') return setSure('flag'); void send({ type: 'flag', room, id: l.id }, 'Reported. You will not see it again.') }} />
                  <Button kind="plain" icon="slash" label={sure === 'block' ? 'Tap again to block' : 'Block'} onPress={() => { if (sure !== 'block') return setSure('block'); void send({ type: 'block', who: l.by }, 'Blocked. They are not told.') }} /></>}
            </Row>}
          </View>
        </View>)}
      </ScrollView>
      <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderColor: c.line }}>
        <Note text={view?.muted ? `Your messages are paused until ${clock(view.muted)}.` : note} bad={bad} />
        {view?.joined ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <TextInput accessibilityLabel="Message to this room" value={text} onChangeText={t => { setText(t); setNote('') }} multiline maxLength={500} placeholder="Write in any language. Everyone can read it." placeholderTextColor={c.muted}
            onKeyPress={e => { const k = e as unknown as { key?: string; shiftKey?: boolean; preventDefault: () => void }; if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); say() } }}
            style={{ flex: 1, minHeight: 48, maxHeight: 130, borderRadius: 24, borderWidth: 1, borderColor: c.rim, paddingHorizontal: 18, paddingVertical: 12, fontFamily: sans, fontSize: 16, color: c.ink, backgroundColor: c.card }} />
          <IconButton icon="send" label="Send" active={!!text.trim()} onPress={() => { if (!view.muted) say() }} /></View>
          : view && <View style={{ gap: 10, maxWidth: 440 }}>
            {!handle && <Field label="Your public handle" value={name} onChangeText={setName} maxLength={24} autoCapitalize="none" placeholder="yourname" />}
            <Check label="I am 13 or older, and I will be kind" checked={old} onPress={() => setOld(!old)} />
            <Row><Button kind="primary" icon="message-circle" label={busy ? 'Joining…' : 'Join the conversation'} disabled={busy || !old} onPress={() => void join()} /></Row>
          </View>}
        {!view && !!note && <Row><Button label="Try again" onPress={load} /></Row>}
      </View>
    </Card>
    <T kind="small">These rooms are public. Do not share where you live or how to reach you. Messages are deleted after 14 days.</T>
  </>
}
