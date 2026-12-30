import { useCallback, useEffect, useState } from 'react'
import Feather from '@expo/vector-icons/Feather'
import { Linking, Pressable, Text, TextInput, View } from 'react-native'
import { tagsIn } from '../core/posts'
import { sans, useTheme } from '../design/theme'
import type { Icon } from '../design/Glyph'
import { Button, Card, Chips, Field, Note, Row, T, useLayout } from '../design/ui'
import { dictate } from '../providers/sarvam'
import { Recorder } from './Recorder'
import { act, loadFeed, newSecret, type FeedView } from '../providers/social'
import type { Action } from '../../worker/social'
import { useApp } from '../state'
import { handleFrom } from './ProfileFields'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Avatar } from './Avatar'
import { ChallengeRail } from './ChallengeRail'
import { Challenges } from './Challenges'
import { Ladder, useScore } from './Ladder'
import { Today } from './Today'
import { Daily } from './Daily'
import { daysLeft, weekOf } from '../core/daily'
import { dayKey } from '../core/data'
import { Hold } from './Hold'
import { handOff } from './handoff'
import { Tabs } from '../design/Tabs'
import { copyText } from '../platform/share'
import { nameOf } from '../core/languages'
import { LANGUAGES } from '../core/places'
import { SearchBar } from './SearchBar'

function Rich({ text, onTag }: { text: string; onTag: (t: string) => void }) {
  const c = useTheme()
  return <T>{text.split(/([#@][\p{L}\p{M}\p{N}_]+)/u).map((part, i) => /^[#@]./u.test(part)
    ? <Text key={i} accessibilityRole="link" onPress={() => onTag(part.slice(part.startsWith('@') ? 1 : 0).toLowerCase())} style={{ color: c.accent }}>{part}</Text> : part)}</T>
}

/** The public side of eaves: a feed, challenge levels, challenges between people and an opt-in leaderboard. */
export function Community({ tab }: { tab: 'feed' | 'board' | 'duels' }) {
  const app = useApp()
  const { handle, account, avatar, animal } = app.data.profile
  const [feed, setFeed] = useState<FeedView>()
  const [note, setNote] = useState('')
  /** Which button just worked, so it can say so for a moment. */
  const [sent, setSent] = useState('')
  useEffect(() => { if (!sent) return; const t = setTimeout(() => setSent(''), 1800); return () => clearTimeout(t) }, [sent])
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState(handle || handleFrom(app.data.profile.name))
  const [naming, setNaming] = useState(false)
  /** The reply whose button was tapped once. */
  const [tapped, setTapped] = useState('')
  const [leaving, setLeaving] = useState(false)
  const c = useTheme()
  const router = useRouter()
  const [text, setText] = useState('')
  /** How many posts are on the page. The rest wait for a tap. */
  const [far, setFar] = useState(6)
  const [sort, setSort] = useState<'new' | 'top'>('new')
  const [query, setQuery] = useState('')
  const [replying, setReplying] = useState('')
  const [reply, setReply] = useState('')
  const latest = app.data.history[0]
  const [attach, setAttach] = useState(false)
  const [talking, setTalking] = useState(false)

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
      setFeed(await act(secret, { ...action, handle: who, animal: animal ?? '' }))
      app.update(d => ({ profile: { ...d.profile, handle: who, account: secret } }))
      setNaming(false); setNote(done); return true
    } catch (e) { setNote((e as Error).message); return false }
    finally { setBusy(false) }
  }

  const q = query.trim().toLowerCase()
  const shown = (feed?.posts ?? []).filter(p => !app.data.hidden.includes(p.by.toLowerCase())).filter(p => !q || [p.by, p.text, p.phrase, p.language, ...p.replies.map(r => r.by + ' ' + r.text)].join(' ').toLowerCase().includes(q))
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
  const score = useScore()
  const { play, daily: asked, tab: want } = useLocalSearchParams<{ play?: string; daily?: string; tab?: string }>()
  const [daily, setDaily] = useState(asked === '1')
  const [part, setPart] = useState<'today' | 'levels' | 'friends'>(play === '1' || want === 'levels' ? 'levels' : want === 'friends' ? 'friends' : 'today')
  const [span, setSpan] = useState<'week' | 'all'>('week')
  const share = () => { if (!sent) void send({ type: 'score', ...score }, 'Your score is on the board.').then(ok => { if (ok) setSent('score') }) }
  const face = (x: { by: string; face: string; mine?: boolean }, size: number) => <Avatar uri={x.mine ? avatar : undefined} animal={x.mine ? animal ?? x.face : x.face} name={x.by} size={size} />
  const me = <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
    <Avatar uri={avatar} animal={animal} name={name || 'You'} size={44} />
    {handle && !naming ? <><T kind="strong" style={{ flex: 1 }}>@{handle}</T><Button kind="plain" label="Change" onPress={() => setNaming(true)} /></>
      : <View style={{ flex: 1 }}><Field label="Choose a public handle" value={name} onChangeText={setName} maxLength={24} autoCapitalize="none" placeholder="yourname" /></View>}
  </View>
  const count = (icon: Icon, n: number, label: string, on: boolean, run: () => void, tint = c.action) => <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${n}`} aria-pressed={on} disabled={busy} onPress={run} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, minWidth: 58, minHeight: 44, transform: [{ scale: pressed ? .9 : 1 }] })}>
    <Feather name={icon} size={18} color={on ? tint : c.muted} /><T kind="small" color={on ? tint : c.muted}>{n || ''}</T></Pressable>
  if (tab === 'duels') return <View style={{ maxWidth: 680, width: '100%', alignSelf: 'center', gap: 16 }}>
    <Tabs label="challenge sections" tabs={[['today', 'Today'], ['levels', 'Levels'], ['friends', `Against others${feed?.duels?.some(d => d.forMe && !d.played && !d.over) ? ' •' : ''}`]] as const} open={part} onOpen={setPart} />
    {part === 'today' && <><Today onDaily={() => setDaily(true)} />
      <Daily start={daily} onStart={() => setDaily(true)} onEnd={() => setDaily(false)} onShare={share} sharing={busy} note={note} /></>}
    {part === 'levels' && <Ladder onShare={share} sharing={busy} note={note} start={play === '1'} />}
    {part === 'friends' && <>{(!handle || naming) && <Card>{me}</Card>}
      <Challenges duels={feed?.duels} busy={busy} send={send} /></>}
    <Note text={note} />
  </View>
  if (tab === 'board') {
    const rows = (span === 'week' ? feed?.week?.filter(s => s.week === weekOf(dayKey(Date.now()))).map(s => ({ ...s, xp: s.points, level: 0 })) : feed?.board)?.filter(s => !app.data.hidden.includes(s.by.toLowerCase())) ?? []
    const top = rows.slice(0, 3), place = [1, 0, 2].filter(i => top[i])
    return <View style={{ maxWidth: 680, width: '100%', alignSelf: 'center', gap: 16 }}>
      <Row style={{ justifyContent: 'center' }}><Button icon="award" label="This week" selected={span === 'week'} onPress={() => setSpan('week')} /><Button label="All time" selected={span === 'all'} onPress={() => setSpan('all')} /></Row>
      {span === 'week' && <T center>Weekly tournament · {daysLeft(dayKey(Date.now()))} {daysLeft(dayKey(Date.now())) === 1 ? 'day' : 'days'} left. Points start again on Monday.</T>}
      {top.length > 0 && <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 10 }}>{place.map(i => { const s = top[i]!; return <View key={s.by} style={{ flex: 1, maxWidth: 180, alignItems: 'center', gap: 6 }}>
        {face(s, i ? 62 : 86)}<T kind="label" lines={1}>@{s.by}</T><T kind="small">{s.xp} points</T>
        <View style={{ alignSelf: 'stretch', height: [120, 88, 64][i], borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: ['#57CC99', '#38A3A5', '#22577A'][i], alignItems: 'center', justifyContent: 'center' }}><T kind="title" color={i ? '#fff' : '#06281C'}>{i + 1}</T></View></View> })}</View>}
      <Card>{me}
        <Row style={{ justifyContent: 'space-between' }}><T>{span === 'week' ? `${score.points} points this week` : `${score.xp} points · ${score.level} levels`} · {score.streak} day streak</T><Button kind="primary" sent={sent === 'score' ? 'Sent' : undefined} label={span === 'week' ? 'Enter the tournament' : 'Put my score on the board'} disabled={busy} onPress={share} /></Row>
        {!score.xp && <Button icon="zap" label="Play a level to earn points" onPress={() => router.push('/app/challenges?tab=levels')} />}
        <T kind="small">Shares your handle, animal, points, levels, answers and streak. Sent only when you tap.</T><Note text={note} /></Card>
      {feed && !rows.length && <T kind="small" center>No scores yet. Be the first.</T>}
      <View>{rows.map((s, i) => <View key={s.by} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 64, borderBottomWidth: 1, borderColor: c.line, paddingHorizontal: 10, backgroundColor: s.mine ? c.tint : 'transparent', borderRadius: s.mine ? 12 : 0 }}>
        <T kind="strong" color={i < 3 ? c.action : c.muted} style={{ width: 28 }}>{i + 1}</T>{face(s, 42)}
        <View style={{ flex: 1, minWidth: 0 }}><T kind="strong" lines={1}>@{s.by}{s.mine ? ' (you)' : ''}</T><T kind="small">{s.level ? `${s.level} levels · ` : ''}{s.streak} day streak</T></View><T kind="heading">{s.xp}</T></View>)}</View>
    </View>
  }
  const line = { borderBottomWidth: 1, borderColor: c.rim, paddingVertical: 16, paddingHorizontal: wide ? 20 : 4 } as const
  const main = <View style={wide ? { borderWidth: 1, borderColor: c.rim, borderRadius: 18, overflow: 'hidden' } : undefined}>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.rim }}>{([['new', 'Latest'], ['top', 'Popular']] as const).map(([k, l]) => <Pressable key={k} accessibilityRole="tab" aria-selected={sort === k} onPress={() => setSort(k)} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
      <T kind="strong" color={sort === k ? c.ink : c.muted}>{l}</T><View style={{ position: 'absolute', bottom: 0, height: 3, width: 56, borderRadius: 2, backgroundColor: sort === k ? c.action : 'transparent' }} /></Pressable>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh" onPress={refresh} style={{ width: 52, alignItems: 'center', justifyContent: 'center' }}><Feather name="refresh-cw" size={17} color={c.muted} /></Pressable></View>
    <View style={[line, { flexDirection: 'row', gap: 12 }]}>
      <Avatar uri={avatar} animal={animal} name={name || 'You'} size={44} />
      <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
        {(!handle || naming) && <Field label="Choose a public handle" value={name} onChangeText={setName} maxLength={24} autoCapitalize="none" placeholder="yourname" />}
        <TextInput accessibilityLabel="Write a post" value={text} onChangeText={setText} multiline maxLength={500} placeholder="What did you hear today?" placeholderTextColor={c.muted}
          style={{ minHeight: text || attach ? 84 : 44, fontFamily: sans, fontSize: 19, lineHeight: 27, paddingTop: 8, color: c.ink, textAlignVertical: 'top', borderRadius: 8 }} />
        {attach && latest && <View style={{ borderWidth: 1, borderColor: c.rim, borderRadius: 14, padding: 14, gap: 4 }}><T kind="small">{nameOf(latest.lang)}</T><T kind="script">{latest.native}</T></View>}
        {!!text && <Chips>{[...popular, ...starters].slice(0, 6).map(tag)}</Chips>}
        {talking && <Recorder small clip={null} busy={busy} limit={30} status={busy ? 'Writing it down…' : undefined} note="Up to 30 seconds. Sarvam Dictate turns it into clean text." onClip={clip => { if (!clip) return; setBusy(true); setNote(''); dictate(clip).then(t => { if (!t) throw new Error('No clear speech came through.'); setText(v => (v + ' ' + t).trim().slice(0, 500)); setTalking(false) }).catch(e => setNote((e as Error).message)).finally(() => setBusy(false)) }} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
          {([['mic', talking ? 'Close the recorder' : 'Say it instead', talking, () => setTalking(!talking)], ...(latest ? [['repeat', attach ? 'Remove my last translation' : 'Attach my last translation', attach, () => setAttach(!attach)]] : []), ['image', 'Keep a photo post on this device', false, () => router.push('/app/journal')], ['zap', 'Challenge someone', false, () => router.push('/app/challenges')]] as [Icon, string, boolean, () => void][]).map(([icon, label, on, run]) =>
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} aria-pressed={on} onPress={run} style={{ width: 42, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 }}><Feather name={icon} size={19} color={on ? c.action : '#57CC99'} /></Pressable>)}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 'auto', gap: 8 }}><T kind="small">{text.length > 400 ? 500 - text.length : ''}</T>
          <Button kind="primary" sent={sent === 'post' ? 'Sent' : undefined} label={busy ? 'Posting…' : 'Post'} disabled={sent !== 'post' && (busy || !(text.trim() || attach))} onPress={() => { if (!sent) void send({ type: 'post', text, phrase: attach && latest ? latest.native : '', language: attach && latest ? nameOf(latest.lang) ?? '' : '' }).then(ok => { if (ok) { setSent('post'); setText(''); setAttach(false) } }) }} style={{ borderRadius: 22, paddingHorizontal: 20 }} /></View>
        </View>
        <T kind="small" style={{ fontSize: 13 }}>Public.{handle && !naming ? ` Posting as @${handle}.` : ''}</T>
        <Note text={note} />
      </View>
    </View>
    {!feed && !note && <View style={line}><T kind="small">Loading…</T></View>}
    {feed && !shown.length && <View style={[line, { alignItems: 'center', gap: 6, paddingVertical: 44 }]}><T kind="heading">{q ? 'Nothing matches' : 'Start the first thread'}</T><T kind="small" center>{q ? 'Try another word, tag or person.' : 'A word you heard, a sign you read, a question about a phrase.'}</T></View>}
    {shown.slice(0, far).map(p => <View key={p.id} style={[line, { flexDirection: 'row', gap: 12, paddingBottom: 6 }]}>
      <View style={{ alignItems: 'center', gap: 8 }}>{face(p, 44)}{p.replies.length > 0 && <View style={{ flex: 1, width: 2, borderRadius: 1, backgroundColor: c.line }} />}</View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Hold title={`@${p.by}`} acts={[
          { label: 'Reply', icon: 'message-circle', run: () => { setReplying(p.id); setReply(`@${p.by} `) } },
          { label: 'Copy', icon: 'copy', run: () => void copyText([p.text, p.phrase].filter(Boolean).join('\n')) },
          { label: 'Open in Translate', icon: 'repeat', run: () => { handOff(p.phrase || p.text, 'unknown'); router.push('/app/translate') } },
          ...(p.mine ? [{ label: 'Share on X', icon: 'twitter' as const, run: () => tweet([p.text, p.phrase].filter(Boolean).join(' ').slice(0, 180)) }] : []),
          ...(p.mine ? [] : [{ label: 'Add friend', icon: 'user-plus' as const, run: () => router.push(`/app/friends?add=${encodeURIComponent(p.by)}`) }, { label: `Hide @${p.by}`, icon: 'eye-off' as const, run: () => { app.update(d => ({ hidden: [...new Set([...d.hidden, p.by.toLowerCase()])] })); setNote(`You will not see @${p.by} here again. Undo it in Profile.`) } }]),
          p.mine ? { label: 'Delete post', icon: 'trash-2', danger: true, confirm: 'The post and its replies are removed for everyone. This cannot be undone.', run: () => void send({ type: 'delete', id: p.id }, 'Deleted.') }
            : { label: 'Report post', icon: 'flag', danger: true, run: () => void send({ type: 'report', id: p.id }, 'Reported.') }]}>
          <Row style={{ gap: 6 }}><T kind="strong">@{p.by}</T><T kind="small">{ago(p.at)}</T></Row></Hold>
        {!!p.text && <Rich text={p.text} onTag={setQuery} />}
        {!!p.phrase && <View style={{ borderWidth: 1, borderColor: c.rim, borderRadius: 14, padding: 14, gap: 4, marginTop: 8 }}><T kind="small">{p.language}</T><T kind="script">{p.phrase}</T></View>}
        <View style={{ flexDirection: 'row', gap: 14, marginLeft: -2 }}>
          {count('message-circle', p.replies.length, 'Reply', replying === p.id, () => { setReplying(replying === p.id ? '' : p.id); setReply(`@${p.by} `) }, '#80ED99')}
          {count('repeat', p.reposts, 'Repost', p.reposted, () => void send({ type: 'repost', id: p.id }), '#57CC99')}
          {count('heart', p.likes, 'Like', p.liked, () => void send({ type: 'like', id: p.id }), '#FF6B8A')}
        </View>
        {replying === p.id && <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', paddingBottom: 10 }}><View style={{ flex: 1 }}><Field label="Your reply" value={reply} onChangeText={setReply} maxLength={300} autoFocus /></View>
          <Button kind="primary" label="Reply" disabled={busy || !reply.trim()} onPress={() => void send({ type: 'reply', id: p.id, text: reply }).then(ok => { if (ok) { setReply(''); setReplying('') } })} /></View>}
        {p.replies.filter(r => !app.data.hidden.includes(r.by.toLowerCase())).map(r => <View key={r.id} style={{ flexDirection: 'row', gap: 10, paddingVertical: 8 }}>{face(r, 30)}<View style={{ flex: 1 }}><Row style={{ gap: 6 }}><T kind="label">@{r.by}</T><T kind="small">{ago(r.at)}</T></Row><Rich text={r.text} onTag={setQuery} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel={r.mine || p.mine ? `Remove the reply by ${r.by}` : `Report the reply by ${r.by}`} disabled={busy} onPress={() => { if (tapped !== r.id) return setTapped(r.id); setTapped(''); void send(r.mine || p.mine ? { type: 'unreply', id: p.id, reply: r.id } : { type: 'report', id: p.id, reply: r.id }, r.mine || p.mine ? 'Removed.' : 'Reported. Three reports hide it.') }} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>{tapped === r.id ? <T kind="label" color={c.danger}>Sure?</T> : <Feather name={r.mine || p.mine ? 'trash-2' : 'flag'} size={15} color={c.muted} />}</Pressable></View>)}
      </View>
    </View>)}
    {shown.length > far && <View style={{ padding: 14, alignItems: 'center' }}><Button icon="chevron-down" label={`Show more (${shown.length - far})`} onPress={() => setFar(far + 6)} /></View>}
    {account && <View style={{ padding: 14, alignItems: 'center' }}><Button kind="plain" label={leaving ? 'Tap again to remove it all' : 'Remove everything I shared'} disabled={busy} onPress={() => { if (leaving) void send({ type: 'leave' }, 'Your public posts, replies, challenges and score are removed.'); setLeaving(!leaving) }} /></View>}
  </View>
  const find = <SearchBar label="Search the feed" value={query} onChange={setQuery} placeholder="Words, #tags or people" />
  const trends = (popular.length > 0 || people.length > 0) && <Card>
    {popular.length > 0 && <><T kind="heading">Trending</T>{popular.slice(0, 5).map(t => <Pressable key={t} accessibilityRole="button" accessibilityLabel={t} aria-pressed={query === t} onPress={() => setQuery(query === t ? '' : t)} style={{ paddingVertical: 8 }}><T kind="strong">{t}</T><T kind="small">{uses(t)} {uses(t) === 1 ? 'post' : 'posts'}</T></Pressable>)}</>}
    {people.length > 0 && <><T kind="heading">Most active</T>{people.map(([by, n]) => { const x = feed!.posts.find(p => p.by === by)!; return <Pressable key={by} accessibilityRole="button" accessibilityLabel={`@${by}`} onPress={() => setQuery(query === by.toLowerCase() ? '' : by.toLowerCase())} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 48 }}>{face(x, 34)}<T style={{ flex: 1 }} lines={1}>@{by}</T><T kind="small">{n}</T></Pressable> })}</>}
  </Card>
  return wide ? <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}><View style={{ flex: 1, minWidth: 0, maxWidth: 680 }}>{main}</View><View style={{ width: 320, gap: 16 }}>{find}{trends}<ChallengeRail feed={feed} /></View></View>
    : <>{find}{main}{trends}<ChallengeRail feed={feed} /></>
}
/** Short, the way feeds write it. */
const ago = (at: number, now = Date.now()) => { const m = Math.floor((now - at) / 60_000); return m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : m < 10080 ? `${Math.floor(m / 1440)}d` : new Date(at).toLocaleDateString() }
