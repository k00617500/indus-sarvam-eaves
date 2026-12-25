import { useCallback, useEffect, useState } from 'react'
import { Linking, Text, TextInput, View } from 'react-native'
import { tagsIn } from '../core/posts'
import { sans, useTheme } from '../design/theme'
import { Button, Card, Chips, Field, IconButton, Note, Row, T, useLayout } from '../design/ui'
import { act, loadFeed, newSecret, type FeedView } from '../providers/social'
import type { Action } from '../../worker/social'
import { useApp } from '../state'
import { useRouter } from 'expo-router'
import { Avatar } from './Avatar'
import { ChallengeRail } from './ChallengeRail'
import { Challenges } from './Challenges'
import { Hold } from './Hold'
import { handOff } from './handoff'
import { copyText } from '../platform/share'
import { nameOf } from '../core/languages'
import { LANGUAGES } from '../core/places'
import { act as move } from '../motion/fx'
import { SearchBar } from './SearchBar'

function Rich({ text, onTag }: { text: string; onTag: (t: string) => void }) {
  const c = useTheme()
  return <T>{text.split(/([#@][\p{L}\p{M}\p{N}_]+)/u).map((part, i) => /^[#@]./u.test(part)
    ? <Text key={i} accessibilityRole="link" onPress={() => onTag(part.slice(part.startsWith('@') ? 1 : 0).toLowerCase())} style={{ color: c.accent }}>{part}</Text> : part)}</T>
}

/** The public side of eaves: a feed, challenges between people and an opt-in leaderboard. */
export function Community({ tab }: { tab: 'feed' | 'board' | 'duels' }) {
  const app = useApp()
  const { handle, account, avatar } = app.data.profile
  const [feed, setFeed] = useState<FeedView>()
  const [note, setNote] = useState('')
  /** Which button just worked, so it can say so for a moment. */
  const [sent, setSent] = useState('')
  useEffect(() => { if (!sent) return; const t = setTimeout(() => setSent(''), 1800); return () => clearTimeout(t) }, [sent])
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState(handle)
  const [naming, setNaming] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const c = useTheme()
  const router = useRouter()
  const [text, setText] = useState('')
  const [sort, setSort] = useState<'new' | 'top'>('new')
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
      setNaming(false); setNote(done); return true
    } catch (e) { setNote((e as Error).message); return false }
    finally { setBusy(false) }
  }

  const q = query.trim().toLowerCase()
  const shown = (feed?.posts ?? []).filter(p => !q || [p.by, p.text, p.phrase, p.language, ...p.replies.map(r => r.by + ' ' + r.text)].join(' ').toLowerCase().includes(q))
  const said = (feed?.posts ?? []).map(p => [p.text, ...p.replies.map(r => r.text)].join(' ').toLowerCase())
  const uses = (t: string) => said.filter(x => new RegExp(t + '(?![\\p{L}\\p{M}\\p{N}_])', 'u').test(x)).length
  const popular = tagsIn(said).filter(t => t.startsWith('#')).slice(0, 10)
  /** Starting points, named as suggestions so they are never mistaken for real activity. */
  const starters = [`#Learn${LANGUAGES[app.lang].replace(/[^\p{L}]/gu, '')}`, '#PhraseOfTheDay', '#HeardToday', '#StreetSigns', '#MarketTalk', '#AskingTheWay', '#NewYearResolution', '#SarvamAI'].filter(t => !popular.includes(t.toLowerCase()))
  const people = [...(feed?.posts ?? []).reduce((m, p) => m.set(p.by, (m.get(p.by) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 5)
  if (sort === 'top') shown.sort((a, b) => b.likes + b.reposts + b.replies.length - (a.likes + a.reposts + a.replies.length) || b.at - a.at)
  const addTag = (t: string) => setText(v => (v.toLowerCase().includes(t.toLowerCase()) || v.length + t.length > 498 ? v : (v.trimEnd() + ' ' + t).trimStart() + ' '))
  const tweet = (words: string) => void Linking.openURL('https://x.com/intent/post?text=' + encodeURIComponent(words + ' @SarvamAI @SarvamForDevs #SarvamYearEndHackathon'))
  const tag = (t: string) => <Button key={t} label={t} onPress={() => addTag(t)} />
  const { content } = useLayout()
  const wide = content >= 880
  const main = <>
    <Card>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <Avatar uri={avatar} name={name || 'You'} size={44} />
        <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
          {handle && !naming ? <Row style={{ minHeight: 44 }}><T kind="strong">@{handle}</T><Button kind="plain" label="Change" onPress={() => setNaming(true)} /></Row>
            : <Field label="Public handle" value={name} onChangeText={setName} maxLength={24} autoCapitalize="none" placeholder="yourname" />}
          {tab === 'feed' && <>
            <TextInput accessibilityLabel="Write a post" value={text} onChangeText={setText} multiline maxLength={500} placeholder="What did you learn today?" placeholderTextColor={c.muted}
              style={{ minHeight: 76, borderRadius: 12, fontFamily: sans, fontSize: 18, lineHeight: 27, color: c.ink, textAlignVertical: 'top' }} />
            {attach && latest && <View style={{ borderLeftWidth: 2, borderColor: c.accent, paddingLeft: 12 }}><T kind="small">{nameOf(latest.lang)}</T><T kind="script">{latest.native}</T></View>}
            {popular.length > 0 && <><T kind="small">Popular tags</T><Chips>{popular.map(tag)}</Chips></>}
            <T kind="small">Suggested tags</T><Chips>{starters.slice(0, 6).map(tag)}</Chips>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', borderTopWidth: 1, borderColor: c.rim, paddingTop: 12 }}>
              <IconButton icon="image" label="Post a photo on this device" onPress={() => router.push('/app/journal')} />
              {latest && <IconButton icon="repeat" active={attach} label={attach ? 'Remove my last translation' : 'Attach my last translation'} onPress={() => setAttach(!attach)} />}
              <T kind="small" style={{ marginLeft: 'auto' }}>{text.length} / 500</T>
              <Button kind="primary" sent={sent === 'post' ? 'Sent' : undefined} label={busy ? 'Posting…' : 'Post'} disabled={sent !== 'post' && (busy || !(text.trim() || attach))} onPress={() => { if (!sent) void send({ type: 'post', text, phrase: attach && latest ? latest.native : '', language: attach && latest ? nameOf(latest.lang) ?? '' : '' }).then(ok => { if (ok) { setSent('post'); setText(''); setAttach(false) } }) }} />
            </View>
            <T kind="small">Anyone using eaves can read your post and handle. Photos stay on this device, under On this device.</T>
          </>}
          {tab === 'board' && <>
            <Button kind="primary" sent={sent === 'score' ? 'Sent' : undefined} label="Put my score on the board" disabled={busy} onPress={() => { if (!sent) void send({ type: 'score', solid: app.mastered, answers: app.data.attempts.length, streak: app.streak }, 'Your score is on the board.').then(ok => { if (ok) setSent('score') }) }} />
            <T kind="small">Shares your handle, solid phrases, answers and streak. Scores are reported by each device and are not verified.</T>
          </>}
        </View>
      </View>
      <Note text={note} />
    </Card>
    {tab === 'duels' && <Challenges duels={feed?.duels} busy={busy} send={send} />}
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
      <Row style={{ flexWrap: 'nowrap' }}><View style={{ flex: 1 }}><SearchBar label="Search the feed" value={query} onChange={setQuery} placeholder="Words, #tags or people" /></View><IconButton icon="refresh-cw" label="Refresh" onPress={refresh} /></Row>
      {popular.length > 0 && <><T kind="heading">Popular tags</T><Chips>{popular.map(t => <Button key={t} label={`${t}  ${uses(t)}`} selected={query === t} onPress={() => setQuery(query === t ? '' : t)} />)}</Chips></>}
      {people.length > 0 && <><T kind="heading">Most active</T><Chips>{people.map(([by, n]) => <Button key={by} label={`@${by}  ${n}`} selected={query === by.toLowerCase()} onPress={() => setQuery(query === by.toLowerCase() ? '' : by.toLowerCase())} />)}</Chips></>}
      {shown.length > 1 && <View {...move('hop')} style={{ flexDirection: 'row', gap: 8 }}><Button label="Latest" selected={sort === 'new'} onPress={() => setSort('new')} /><Button label="Top" selected={sort === 'top'} onPress={() => setSort('top')} /></View>}
      {feed && !shown.length && <T kind="small">{q ? 'Nothing matches.' : 'No posts yet. Start the first thread.'}</T>}
      {shown.map(p => <Card key={p.id}>
        <Hold title={`@${p.by}`} acts={[
          { label: 'Reply', icon: 'message-circle', run: () => { setReplying(p.id); setReply(`@${p.by} `) } },
          { label: 'Copy', icon: 'copy', run: () => void copyText([p.text, p.phrase].filter(Boolean).join('\n')) },
          { label: 'Open in Translate', icon: 'repeat', run: () => { handOff(p.phrase || p.text, 'unknown'); router.push('/app/translate') } },
          p.mine ? { label: 'Delete post', icon: 'trash-2', danger: true, confirm: 'The post and its replies are removed for everyone. This cannot be undone.', run: () => void send({ type: 'delete', id: p.id }, 'Deleted.') }
            : { label: 'Report post', icon: 'flag', danger: true, run: () => void send({ type: 'report', id: p.id }, 'Reported.') }]}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Avatar uri={p.mine ? avatar : undefined} name={p.by} size={40} />
          <View style={{ flex: 1 }}><T kind="strong">@{p.by}</T><T kind="small">{new Date(p.at).toLocaleString()}</T></View>
        </View></Hold>
        {!!p.text && <Rich text={p.text} onTag={setQuery} />}
        {!!p.phrase && <><T kind="label">{p.language}</T><T kind="script">{p.phrase}</T></>}
        {p.replies.map(r => <View key={r.id} style={{ flexDirection: 'row', gap: 10, paddingLeft: 8 }}>
          <Avatar name={r.by} size={28} /><View style={{ flex: 1 }}><T kind="label">@{r.by}</T><Rich text={r.text} onTag={setQuery} /></View>
        </View>)}
        <Row>
          <Button kind="plain" icon="heart" label={`${p.likes}`} selected={p.liked} disabled={busy} onPress={() => void send({ type: 'like', id: p.id })} />
          <Button kind="plain" icon="message-circle" label={`${p.replies.length}`} onPress={() => { setReplying(replying === p.id ? '' : p.id); setReply(`@${p.by} `) }} />
          <Button kind="plain" icon="repeat" label={`${p.reposts}`} selected={p.reposted} disabled={busy} onPress={() => void send({ type: 'repost', id: p.id })} />
          {p.mine && <Button kind="plain" icon="twitter" label="Share on X" onPress={() => tweet([p.text, p.phrase].filter(Boolean).join(' ').slice(0, 180))} />}
        </Row>
        {replying === p.id && <>
          <Field label="Your reply" value={reply} onChangeText={setReply} maxLength={300} />
          <Button kind="primary" label="Reply" disabled={busy || !reply.trim()} onPress={() => void send({ type: 'reply', id: p.id, text: reply }).then(ok => { if (ok) { setReply(''); setReplying('') } })} />
        </>}
      </Card>)}
    </>}
    {account && tab === 'feed' && <Button kind="danger" label={leaving ? 'Tap again to remove it all' : 'Remove everything I shared'} disabled={busy} onPress={() => { if (leaving) void send({ type: 'leave' }, 'Your public posts, replies, challenges and score are removed.'); setLeaving(!leaving) }} />}
  </>
  if (tab !== 'feed') return main
  return wide ? <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}><View style={{ flex: 1, minWidth: 0, gap: 16 }}>{main}</View><View style={{ width: 320, gap: 16 }}><ChallengeRail feed={feed} /></View></View>
    : <><ChallengeRail feed={feed} />{main}</>
}
