import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import { AppState, Platform, Pressable, ScrollView, View } from 'react-native'
import { unkind, WHY_UNKIND } from '../../worker/kind'
import { ROOMS, type TalkAction } from '../../worker/talk'
import { FIRST_ANIMAL } from '../core/animals'
import { useTheme } from '../design/theme'
import { Button, Card, Check, Chips, Field, Note, Row, T } from '../design/ui'
import { play } from '../platform/sound'
import { act, newSecret } from '../providers/social'
import { rooms, voiceOf, type RoomsView } from '../providers/talk'
import { useApp } from '../state'
import { Avatar } from './Avatar'
import { handleFrom } from './ProfileFields'
import { Bubble, clock, Composer } from './Chat'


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
  const [editing, setEditing] = useState('')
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
    void send(editing ? { type: 'edit', room, id: editing, text: line } : { type: 'post', room, text: line }).then(ok => { if (ok) { setText(''); setEditing('') } })
  }
  const bad = !!note && !/^(Reported|Blocked)/.test(note)
  return <>
    <Chips>{ROOMS.map(([id, label]) => <Button key={id} icon="hash" label={label} selected={room === id} onPress={() => { setRoom(id); setEditing(''); setText('') }} />)}</Chips>
    <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
      <ScrollView ref={end} style={{ height: 420 }} contentContainerStyle={{ padding: 14, gap: 12, flexGrow: 1, justifyContent: 'flex-end' }}>
        {!view && !note && <T kind="small" center>Loading…</T>}
        {view && !lines.length && <T kind="small" center>Nobody has written here yet. Be the first.</T>}
        {lines.map(l => <Bubble key={l.id} line={l} who={l.mine ? '' : l.handle} side={l.mine ? undefined : <Avatar animal={l.face} name={l.handle} size={34} />}
          onReact={emoji => void send({ type: 'react', room, id: l.id, emoji })} onEdit={() => { setEditing(l.id); setText(l.text); setNote('') }}
          onUnsend={() => void send({ type: 'unpost', room, id: l.id })} onHide={() => void send({ type: 'hide', room, id: l.id })} load={() => voiceOf(account, { room, id: l.id })}
          extra={l.mine || !view?.joined ? [] : [
            { label: 'Report', icon: 'flag', sure: true, run: () => void send({ type: 'flag', room, id: l.id }, 'Reported. You will not see it again.') },
            { label: 'Block', icon: 'slash', sure: true, run: () => void send({ type: 'block', who: l.by }, 'Blocked. They are not told.') }]} />)}
      </ScrollView>
      <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderColor: c.line }}>
        <Note text={view?.muted ? `Your messages are paused until ${clock(view.muted)}.` : note} bad={bad} />
        {view?.joined ? <Composer key={room} label="Message to this room" placeholder="Write in any language. Everyone can read it." text={text} onText={t => { setText(t); setNote('') }}
          editing={!!editing} onCancelEdit={() => { setEditing(''); setText('') }} onSend={() => { if (!view.muted) say() }} off={!!view.muted}
          onVoice={(data, voice) => void send({ type: 'post', room, voice, data })} />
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
