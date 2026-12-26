import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { nameOf } from '../core/languages'
import { dayKey } from '../core/data'
import { useTheme } from '../design/theme'
import { Bar, Button, Card, T } from '../design/ui'
import type { FeedView } from '../providers/social'
import { useApp } from '../state'
import { Avatar } from './Avatar'
import { rank, timeLeft } from './Challenges'

/** Beside the feed on a wide screen, above it on a phone. Every number comes from the server or this device. */
export function ChallengeRail({ feed }: { feed?: FeedView }) {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const goal = 10, done = app.data.attempts.filter(a => dayKey(a.at) === dayKey(Date.now())).length
  const live = (feed?.duels ?? []).filter(d => !d.over).sort((a, b) => rank(a) - rank(b) || +(b.lang === app.lang) - +(a.lang === app.lang) || a.ends - b.ends)
  const open = live.filter(d => !d.mine && !d.played), going = live.filter(d => d.mine || d.played)
  const row = (d: FeedView['duels'][number], action?: boolean) => <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: c.line }}>
    <View style={{ flex: 1, minWidth: 0 }}><T kind="strong" lines={1}>{d.mine ? 'Your challenge' : d.forMe ? `@${d.by} challenged you` : `@${d.by} asks everyone`}</T>
      <T kind="small">{nameOf(d.lang) ?? d.lang} · {d.count} played · {timeLeft(d.ends)}</T></View>
    {action ? <Button kind={d.forMe ? 'primary' : 'quiet'} label="Play" onPress={() => router.push('/app/challenges?tab=friends')} /> : d.score !== null && <T kind="strong">{d.mine ? `${d.score} of 5` : `${d.answers.find(a => a.mine)?.score ?? 0} to ${d.score}`}</T>}
  </View>
  return <>
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T kind="heading">Challenges</T><Button kind="plain" label="See all" onPress={() => router.push('/app/challenges')} /></View>
      <T kind="small">Today’s goal: {Math.min(done, goal)} of {goal} answers</T><Bar value={Math.min(1, done / goal)} label="Today’s goal" />
      {open.slice(0, 3).map(d => row(d, true))}
      {feed && !open.length && <T>No open challenges right now. Start one and dare someone to beat your score.</T>}
      {going.length > 0 && <><T kind="label" style={{ marginTop: 6 }}>In progress</T>{going.slice(0, 3).map(d => row(d))}</>}
      <Button kind="primary" icon="zap" label="Play the next level" onPress={() => router.push('/app/challenges?play=1')} />
    </Card>
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T kind="heading">Leaderboard</T><Button kind="plain" label="Join" onPress={() => router.push('/app/leaderboard')} /></View>
      {(feed?.board ?? []).slice(0, 5).map((s, i) => <View key={s.by} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 40 }}><T kind="small" style={{ width: 18 }}>{i + 1}</T><Avatar uri={s.mine ? app.data.profile.avatar : undefined} animal={s.face} name={s.by} size={28} /><T style={{ flex: 1 }} lines={1}>@{s.by}</T><T kind="strong">{s.xp}</T></View>)}
      {feed && !feed.board.length && <T kind="small">No scores yet. Be the first.</T>}
    </Card>
  </>
}
