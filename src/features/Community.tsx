import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { tagsIn } from '../core/posts'
import { useTheme } from '../design/theme'
import { Button, Card, Field, Note, Row, T, Chips } from '../design/ui'
import { act, loadFeed, newSecret, type FeedView } from '../providers/social'
import type { Action } from '../../worker/social'
import { useApp } from '../state'
import { Avatar } from './Avatar'
import { SearchBar } from './SearchBar'

function Rich({ text, onTag }: { text: string; onTag: (t: string) => void }) {
  const c = useTheme()
  return <T>{text.split(/([#@][\p{L}\p{M}\p{N}_]+)/u).map((part, i) => /^[#@]./u.test(part)
    ? <Text key={i} accessibilityRole="link" onPress={() => onTag(part.slice(part.startsWith('@') ? 1 : 0).toLowerCase())} style={{ color: c.accent }}>{part}</Text> : part)}</T>
}

/** Threads-style public feed and an opt-in leaderboard. */
export function Community() {
  const app = useApp()
  const { handle, account, avatar } = app.data.profile
  const [tab, setTab] = useState<'feed' | 'board'>('feed')
  const [feed, setFeed] = useState<FeedView>()
  const [note, setNote] = useState('')
  /** Which button just worked, so it can say so for a moment. */
  const [sent, setSent] = useState('')
  useEffect(() => { if (!sent) return; const t = setTimeout(() => setSent(''), 1800); return () => clearTimeout(t) }, [sent])
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState(handle)
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [replying, setReplying] = useState('')
  const [reply, setReply] = useState('')
  const latest = app.data.history[0]
  const [attach, setAttach] = useState(false)

  const refresh = useCallback(() => { setNote(''); loadFeed(account).then(setFeed, e => setNote((e as Error).message)) }, [account])
  useEffect(refresh, [refresh])

  async function send(action: Omit<Action, 'handle'>, done = '') {
    const who = name.trim().replace(/^@/, '')
    if (who.length < 2) { setNote('Choose a public handle first.'); return false }
    const secret = account || newSecret()
    // Kept before sending, so a lost reply cannot orphan the handle.
    if (!account) app.update(d => ({ profile: { ...d.profile, account: secret } }))
    setBusy(true); setNote('')
    try {
      setFeed(await act(secret, { ...action, handle: who }))
      app.update(d => ({ profile: { ...d.profile, handle: who, account: secret } }))
      setNote(done); return true
    } catch (e) { setNote((e as Error).message); return false }
    finally { setBusy(false) }
  }

  const q = query.trim().toLowerCase()
  const shown = (feed?.posts ?? []).filter(p => !q || [p.by, p.text, p.phrase, p.language, ...p.replies.map(r => r.by + ' ' + r.text)].join(' ').toLowerCase().includes(q))
  const tags = tagsIn((feed?.posts ?? []).map(p => p.text)).filter(t => t.startsWith('#')).slice(0, 8)
  const mine = app.data.attempts
  return <>
    <Chips>
      <Button label="Feed" icon="message-circle" selected={tab === 'feed'} onPress={() => setTab('feed')} />
      <Button label="Leaderboard" icon="award" selected={tab === 'board'} onPress={() => setTab('board')} />
      <Button label="Refresh" icon="refresh-cw" onPress={refresh} />
    </Chips>
    <Card>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Avatar uri={avatar} name={name || 'You'} size={40} />
        <View style={{ flex: 1 }}><Field label="Public handle" value={name} onChangeText={setName} maxLength={24} autoCapitalize="none" placeholder="yourname" /></View>
      </View>
      {tab === 'feed' ? <>
        <Field label="Start a thread" multiline value={text} onChangeText={setText} maxLength={500} placeholder="What did you learn? Use #tags and @mentions" />
        {latest && <Button icon="repeat" selected={attach} label={attach ? `Attached: ${latest.native.slice(0, 40)}` : 'Attach my last translation'} onPress={() => setAttach(!attach)} />}
        <Button kind="primary" sent={sent === 'post' ? 'Sent' : undefined} label={busy ? 'Posting…' : 'Post publicly'} disabled={sent !== 'post' && (busy || !(text.trim() || attach))} onPress={() => void send({ type: 'post', text, phrase: attach && latest ? latest.native : '', language: attach && latest ? latest.lang : '' }).then(ok => { if (ok) { setSent('post'); setText(''); setAttach(false) } })} />
        <T kind="small">Anyone using eaves can read what you post here, with your handle. Photos and your location are never sent.</T>
      </> : <>
        <Button kind="primary" sent={sent === 'score' ? 'Sent' : undefined} label="Put my score on the board" disabled={busy} onPress={() => void send({ type: 'score', solid: app.mastered, answers: mine.length, streak: app.streak }, 'Your score is on the board.').then(ok => { if (ok) setSent('score') })} />
        <T kind="small">Shares your handle, solid phrases, answers and streak. Scores are reported by each device and are not verified.</T>
      </>}
      <Note text={note} />
    </Card>
    {tab === 'board' && <Card>
      <T kind="heading">Leaderboard</T>
      {!feed?.board.length && <T kind="small">No scores yet. Be the first.</T>}
      {feed?.board.map((s, i) => <View key={s.by} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 48 }}>
        <T kind="heading" style={{ width: 34 }}>{i + 1}</T>
        <Avatar uri={s.mine ? avatar : undefined} name={s.by} size={34} />
        <View style={{ flex: 1 }}><T kind="strong">@{s.by}{s.mine ? ' (you)' : ''}</T><T kind="small">{s.answers} answers · {s.streak} day streak</T></View>
        <T kind="heading">{s.solid}</T>
      </View>)}
    </Card>}
    {tab === 'feed' && <>
      <SearchBar label="Search the feed" value={query} onChange={setQuery} placeholder="Words, #tags or people" />
      {tags.length > 0 && <Row>{tags.map(t => <Button key={t} label={t} selected={query === t} onPress={() => setQuery(query === t ? '' : t)} />)}</Row>}
      {feed && !shown.length && <T kind="small">{q ? 'Nothing matches.' : 'No posts yet. Start the first thread.'}</T>}
      {shown.map(p => <Card key={p.id}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Avatar uri={p.mine ? avatar : undefined} name={p.by} size={40} />
          <View style={{ flex: 1 }}><T kind="strong">@{p.by}</T><T kind="small">{new Date(p.at).toLocaleString()}</T></View>
        </View>
        {!!p.text && <Rich text={p.text} onTag={setQuery} />}
        {!!p.phrase && <><T kind="label">{p.language}</T><T kind="script">{p.phrase}</T></>}
        {p.replies.map(r => <View key={r.id} style={{ flexDirection: 'row', gap: 10, paddingLeft: 8 }}>
          <Avatar name={r.by} size={28} /><View style={{ flex: 1 }}><T kind="label">@{r.by}</T><Rich text={r.text} onTag={setQuery} /></View>
        </View>)}
        <Row>
          <Button kind="plain" icon="heart" label={`${p.likes}`} selected={p.liked} disabled={busy} onPress={() => void send({ type: 'like', id: p.id })} />
          <Button kind="plain" icon="message-circle" label={`${p.replies.length}`} onPress={() => { setReplying(replying === p.id ? '' : p.id); setReply(`@${p.by} `) }} />
          <Button kind="plain" icon="repeat" label={`${p.reposts}`} selected={p.reposted} disabled={busy} onPress={() => void send({ type: 'repost', id: p.id })} />
          {p.mine ? <Button kind="plain" icon="trash-2" label="Delete" disabled={busy} onPress={() => void send({ type: 'delete', id: p.id }, 'Deleted.')} />
            : <Button kind="plain" icon="flag" label="Report" disabled={busy} onPress={() => void send({ type: 'report', id: p.id }, 'Reported.')} />}
        </Row>
        {replying === p.id && <>
          <Field label="Your reply" value={reply} onChangeText={setReply} maxLength={300} />
          <Button kind="primary" label="Reply" disabled={busy || !reply.trim()} onPress={() => void send({ type: 'reply', id: p.id, text: reply }).then(ok => { if (ok) { setReply(''); setReplying('') } })} />
        </>}
      </Card>)}
    </>}
    {account && <Button kind="danger" label="Remove everything I shared" disabled={busy} onPress={() => void send({ type: 'leave' }, 'Your public posts, replies and score are removed.')} />}
  </>
}
