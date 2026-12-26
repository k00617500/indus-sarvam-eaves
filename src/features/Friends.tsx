import { useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import { AppState, Platform, Pressable, ScrollView, TextInput, View } from 'react-native'
import { unkind, WHY_UNKIND } from '../../worker/kind'
import type { TalkAction } from '../../worker/talk'
import { nameOf } from '../core/languages'
import { FIRST_ANIMAL } from '../core/animals'
import { PACKS, PHRASES } from '../content/phrases'
import { Glyph } from '../design/Glyph'
import { sans, useTheme } from '../design/theme'
import { Button, Card, Check, Chips, Field, IconButton, Note, Row, T, useLayout } from '../design/ui'
import { play } from '../platform/sound'
import { act, newSecret } from '../providers/social'
import { talk, type TalkView } from '../providers/talk'
import { useApp } from '../state'
import { handleFrom } from './ProfileFields'
import { Avatar } from './Avatar'
import { Creature } from './Creature'
import { translateLine } from './translateLine'

const clock = (at: number) => { const d = new Date(at), today = new Date().toDateString() === d.toDateString(); return today ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) }
/** Friends, requests and messages. Only people who both said yes can write to each other. */
export function Friends() {
  const app = useApp()
  const c = useTheme()
  const { content } = useLayout()
  const wide = content >= 760
  const { account, handle, animal } = app.data.profile
  const { add } = useLocalSearchParams<{ add?: string }>()
  const [view, setView] = useState<TalkView>()
  const [note, setNote] = useState('')
  const [good, setGood] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState(handle || handleFrom(app.data.profile.name))
  const [old, setOld] = useState(false)
  const [find, setFind] = useState(add ?? '')
  const [open, setOpen] = useState('')
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const [sure, setSure] = useState('')
  const [picked, setPicked] = useState('')
  const [meaning, setMeaning] = useState<Record<string, string>>({})
  const end = useRef<ComponentRef<typeof ScrollView>>(null)
  const chat = view?.friends.find(f => f.id === open), count = chat?.lines.length ?? 0

  const load = useCallback(() => { if (account) talk(account).then(v => { setView(v); setNote('') }, e => setNote((e as Error).message)) }, [account])
  useEffect(load, [load])
  // Asks again only while the page is on screen: often in an open chat, slowly otherwise.
  useEffect(() => {
    if (!view?.joined) return
    const seen = () => (Platform.OS === 'web' ? document.visibilityState === 'visible' : AppState.currentState === 'active')
    const t = setInterval(() => { if (seen()) load() }, open ? 15_000 : 60_000)
    return () => clearInterval(t)
  }, [view?.joined, open, load])
  useEffect(() => { if (open && count) { app.update(d => ({ seen: { ...d.seen, [open]: chat!.lines.at(-1)!.at } })); setTimeout(() => end.current?.scrollToEnd({ animated: true }), 60) } }, [open, count])

  async function send(a: TalkAction, done = '') {
    if (!account) return false
    setBusy(true); setNote(''); setGood('')
    try { setView(await talk(account, a)); setGood(done); return true } catch (e) { setNote((e as Error).message); return false } finally { setBusy(false) }
  }
  async function join() {
    const who = name.trim().replace(/^@/, ''), secret = account || newSecret()
    if (who.length < 2) return setNote('Choose a public handle first.')
    setBusy(true); setNote('')
    try {
      if (!account) app.update(d => ({ profile: { ...d.profile, account: secret } }))
      await act(secret, { type: 'hello', handle: who, animal: animal ?? FIRST_ANIMAL })
      app.update(d => ({ profile: { ...d.profile, account: secret, handle: who } }))
      setView(await talk(secret, { type: 'join', adult: true })); play('done')
    } catch (e) { setNote((e as Error).message) } finally { setBusy(false) }
  }
  const say = () => {
    const line = text.trim(), bad = line && unkind(line)
    if (!line) return
    // Told here first, so an honest slip does not count against anyone.
    if (bad) return setNote(WHY_UNKIND[bad])
    void send({ type: 'say', who: open, text: line }).then(ok => { if (ok) setText('') })
  }
  const leaveChat = () => { setOpen(''); setMenu(false); setSure(''); setNote(''); setPicked('') }
  const away = (type: 'block' | 'report' | 'unfriend', done: string) => {
    if (sure !== type) return setSure(type)
    const who = chat?.handle ?? ''
    void send({ type, who: open }, done).then(ok => { if (ok) { if (type !== 'unfriend') app.update(d => ({ hidden: [...new Set([...d.hidden, who.toLowerCase()])] })); leaveChat() } })
  }
  const face = (x: { handle: string; face: string }, size = 44) => <Avatar animal={x.face} name={x.handle} size={size} />

  if (!view?.joined && (!account || view)) return <Card style={{ alignItems: 'center', gap: 16, paddingVertical: 28 }}>
    <Creature id={animal ?? FIRST_ANIMAL} size={150} />
    <T kind="title" center>Practice with friends</T>
    <View style={{ width: '100%', maxWidth: 440, gap: 14 }}>
      {([['user-check', 'Only friends can write to you. Both of you have to say yes.'], ['shield', 'Sexual, harsh and threatening words are stopped before they are sent.'], ['slash', 'Block or report anyone in two taps. They are not told.'], ['clock', 'Messages are deleted after 30 days. They are kept on Vercel and are not end-to-end encrypted.']] as const).map(([icon, t]) => <View key={t} style={{ flexDirection: 'row', gap: 12 }}><Glyph name={icon} size={20} color={c.accent} /><T style={{ flex: 1 }}>{t}</T></View>)}
      {!handle && <Field label="Your public handle" value={name} onChangeText={setName} maxLength={24} autoCapitalize="none" placeholder="yourname" />}
      <Check label="I am 13 or older, and I will be kind" checked={old} onPress={() => setOld(!old)} />
      <Button kind="primary" label={busy ? 'Joining…' : 'Join'} disabled={busy || !old} onPress={() => void join()} />
      <Note text={note} bad />
    </View></Card>
  if (!view) return note ? <Card><Note text={note} bad /><Button label="Try again" onPress={load} /></Card> : <T kind="small">Loading…</T>

  const list = <View style={{ gap: 14, width: wide ? 330 : '100%' }}>
    <Card style={{ gap: 10 }}>
      <Field label="Add a friend" value={find} onChangeText={setFind} maxLength={25} autoCapitalize="none" placeholder="@handle" onSubmitEditing={() => { if (find.trim()) void send({ type: 'ask', to: find }, 'Request sent.').then(ok => { if (ok) setFind('') }) }} />
      <Row><Button kind="primary" icon="user-plus" label="Send request" disabled={busy || find.trim().length < 2} onPress={() => void send({ type: 'ask', to: find }, 'Request sent.').then(ok => { if (ok) setFind('') })} /></Row>
      {!open && <><Note text={note} bad /><Note text={good} /></>}
      {view.sent.length > 0 && <T kind="small">Waiting for {view.sent.map(s => '@' + s.handle).join(', ')}</T>}
    </Card>
    {view.asks.map(a => <Card key={a.id} style={{ gap: 12 }}><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>{face(a)}<View style={{ flex: 1 }}><T kind="strong">@{a.handle}</T><T kind="small">wants to be friends</T></View></View>
      <Row><Button kind="primary" label="Accept" disabled={busy} onPress={() => { play('right'); void send({ type: 'accept', who: a.id }, `You and @${a.handle} are friends.`) }} /><Button label="No thanks" disabled={busy} onPress={() => void send({ type: 'decline', who: a.id })} /><Button kind="plain" label="Block" disabled={busy} onPress={() => void send({ type: 'block', who: a.id }, 'Blocked.')} /></Row></Card>)}
    {!view.friends.length && !view.asks.length && <T kind="small" center>No friends yet. Share your handle @{handle} with someone you know.</T>}
    <View>{view.friends.map(f => { const last = f.lines.at(-1), unread = f.lines.filter(l => !l.mine && l.at > (app.data.seen[f.id] ?? 0)).length
      return <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={`Chat with ${f.handle}${unread ? `, ${unread} new` : ''}`} aria-pressed={open === f.id} onPress={() => { leaveChat(); setGood(''); setOpen(f.id) }}
        style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 68, paddingHorizontal: 10, borderRadius: 16, backgroundColor: open === f.id ? c.tint : 'transparent' }}>
        {face(f)}<View style={{ flex: 1, minWidth: 0 }}><T kind="strong" lines={1}>@{f.handle}</T><T kind="small" lines={1}>{last ? (last.mine ? 'You: ' : '') + last.text : 'Say hello'}</T></View>
        {unread > 0 ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: c.action, alignItems: 'center', justifyContent: 'center' }}><T kind="label" color="#12160A" style={{ fontSize: 13 }}>{unread}</T></View> : last && <T kind="small">{clock(last.at)}</T>}
      </Pressable> })}</View>
    {view.past.length > 0 && <Card style={{ gap: 8 }}><T kind="label">Chats that ended this week</T>{view.past.map(b => <Row key={b.id} style={{ justifyContent: 'space-between' }}><T>{b.handle ? '@' + b.handle : 'Someone who left'}</T><Button kind="plain" icon="flag" label={sure === b.id ? 'Tap again to report' : 'Report'} disabled={busy} onPress={() => { if (sure !== b.id) return setSure(b.id); setSure(''); void send({ type: 'report', who: b.id }, 'Reported and blocked. Thank you.') }} /></Row>)}</Card>}
    {view.blocked.length > 0 && <Card style={{ gap: 8 }}><T kind="label">Blocked</T>{view.blocked.map(b => <Row key={b.id} style={{ justifyContent: 'space-between' }}><T>@{b.handle}</T><Button kind="plain" label="Unblock" disabled={busy} onPress={() => { app.update(d => ({ hidden: d.hidden.filter(h => h !== b.handle.toLowerCase()) })); void send({ type: 'unblock', who: b.id }) }} /></Row>)}</Card>}
  </View>
  const hello = PACKS[app.lang]?.[PHRASES[0]!.id]?.native
  const box = chat && <Card style={{ flex: wide ? 1 : undefined, padding: 0, gap: 0, overflow: 'hidden', minWidth: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 1, borderColor: c.line }}>
      {!wide && <IconButton icon="arrow-left" label="All friends" onPress={leaveChat} />}{face(chat, 38)}<T kind="strong" style={{ flex: 1 }} lines={1}>@{chat.handle}</T><IconButton icon="more-horizontal" label="Safety and more" active={menu} onPress={() => { setMenu(!menu); setSure('') }} /></View>
    {menu && <View style={{ padding: 12, gap: 8, borderBottomWidth: 1, borderColor: c.line, backgroundColor: c.pane }}>
      <Row><Button icon="slash" label={sure === 'block' ? 'Tap again to block' : 'Block'} onPress={() => away('block', 'Blocked. They are not told.')} />
        <Button icon="flag" label={sure === 'report' ? 'Tap again to report' : 'Report and block'} onPress={() => away('report', 'Reported and blocked. Thank you.')} />
        <Button icon="user-minus" label={sure === 'unfriend' ? 'Tap again to remove' : 'Remove friend'} onPress={() => away('unfriend', 'Removed.')} /></Row>
      <T kind="small">Each of these takes this chat away for both of you. A report keeps up to 10 recent messages from each of you for the owner of Eaves to check.</T></View>}
    <ScrollView ref={end} style={{ height: wide ? 420 : 380 }} contentContainerStyle={{ padding: 14, gap: 8, flexGrow: 1, justifyContent: 'flex-end' }}>
      {!count && <T kind="small" center>Say hello in {nameOf(app.lang) ?? 'a new language'}.</T>}
      {chat.lines.map(l => <View key={l.id} style={{ alignItems: l.mine ? 'flex-end' : 'flex-start', gap: 4 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${l.mine ? 'You' : chat.handle}: ${l.text}`} accessibilityHint="Shows translate and delete" onPress={() => setPicked(picked === l.id ? '' : l.id)} style={{ maxWidth: '84%', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, borderBottomRightRadius: l.mine ? 6 : 20, borderBottomLeftRadius: l.mine ? 20 : 6, backgroundColor: l.mine ? '#22577A' : c.pane, borderWidth: l.mine ? 0 : 1, borderColor: c.rim }}>
          <T>{l.text}</T>{!!meaning[l.id] && <T kind="small" style={{ marginTop: 4 }}>{meaning[l.id]}</T>}</Pressable>
        {picked === l.id && <Row style={{ gap: 4 }}><T kind="small">{clock(l.at)}</T>
          <Button kind="plain" icon="repeat" label="Translate" onPress={() => { setMeaning(m => ({ ...m, [l.id]: 'Translating…' })); void translateLine(l.text).then(t => setMeaning(m => ({ ...m, [l.id]: t })), e => setMeaning(m => ({ ...m, [l.id]: (e as Error).message }))) }} />
          {l.mine && <Button kind="plain" icon="trash-2" label="Delete for both" onPress={() => void send({ type: 'unsay', who: open, id: l.id })} />}</Row>}
      </View>)}
    </ScrollView>
    <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderColor: c.line }}>
      {!text && <Chips>{[hello, ...['way', 'food', 'greet'].flatMap(s => PHRASES.filter(p => p.scene === s).slice(0, 2)).map(p => PACKS[app.lang]?.[p.id]?.native)].filter((x): x is string => !!x).slice(0, 5).map((p, i) => <Button key={i} label={p} onPress={() => setText(p)} />)}</Chips>}
      <Note text={view.muted ? `Your messages are paused until ${clock(view.muted)}.` : note} bad />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <TextInput accessibilityLabel={`Message to ${chat.handle}`} value={text} onChangeText={t => { setText(t); setNote('') }} multiline maxLength={500} placeholder="Write in any language" placeholderTextColor={c.muted}
          onKeyPress={e => { const k = e as unknown as { key?: string; shiftKey?: boolean; preventDefault: () => void }; if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); say() } }}
          style={{ flex: 1, minHeight: 48, maxHeight: 130, borderRadius: 24, borderWidth: 1, borderColor: c.rim, paddingHorizontal: 18, paddingVertical: 12, fontFamily: sans, fontSize: 16, color: c.ink, backgroundColor: c.card }} />
        <IconButton icon="send" label="Send" active={!!text.trim()} onPress={() => { if (!busy && !view.muted) say() }} /></View>
    </View></Card>
  if (!wide) return box ?? list
  return <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>{list}{box ?? <Card style={{ flex: 1, minHeight: 360, alignItems: 'center', justifyContent: 'center', gap: 12 }}><Creature id={animal ?? FIRST_ANIMAL} size={150} /><T kind="small" center>Choose a friend to open your chat.</T></Card>}</View>
}
