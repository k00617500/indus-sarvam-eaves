import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { daysLeft, earn, GOALS, GOAL_XP, goalProgress, weekPoints } from '../core/daily'
import { dayKey } from '../core/data'
import { FIRST_ANIMAL } from '../core/animals'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { useLayout, Bar, Card, Row, T } from '../design/ui'
import { play } from '../platform/sound'
import { useApp } from '../state'
import { Creature } from './Creature'

/** Three small goals a day. The person collects each one, and their animal answers. */
export function Today({ onDaily }: { onDaily?: () => void }) {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const { content } = useLayout()
  const [call, setCall] = useState(0)
  const day = dayKey(Date.now()), got = goalProgress(app.data, day, dayKey), done = app.data.days[day]?.done ?? [], all = GOALS.every(g => done.includes(g.id))
  const ready = GOALS.filter(g => got[g.id] >= 1 && !done.includes(g.id)).length
  return <Card style={{ gap: 14 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Creature id={app.data.profile.animal ?? FIRST_ANIMAL} size={content < 360 ? 72 : 104} call={call} onPress={() => setCall(call + 1)} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <T kind="heading">{all ? 'All done for today' : ready ? 'Something to collect' : 'Today'}</T>
        <T kind="small">{weekPoints(app.data.days, day)} points this week · {daysLeft(day)} {daysLeft(day) === 1 ? 'day' : 'days'} left in the tournament</T>
        <Row style={{ gap: 6 }}><Bar value={done.length / 3} label="Goals finished today" /><T kind="label">{done.length} of 3</T></Row>
      </View>
    </View>
    {GOALS.map(g => { const paid = done.includes(g.id), full = got[g.id] >= 1 && !paid
      return <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={full ? `Collect ${GOAL_XP} points for: ${g.label}` : g.label} disabled={paid}
        onPress={() => { if (full) { app.update(d => ({ days: earn(d.days, day, GOAL_XP, g.id) })); play(done.length === 2 ? 'done' : 'right'); setCall(call + 1) } else if (g.id === 'daily' && onDaily) onDaily(); else router.push((g.id === 'daily' ? '/app/challenges?daily=1' : g.to) as Href) }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: full ? c.action : c.rim, backgroundColor: full ? c.action : c.pane, opacity: pressed ? .8 : paid ? .6 : 1 })}>
        <Glyph name={paid ? 'check-circle' : g.icon} size={20} color={full ? '#12160A' : paid ? '#80ED99' : c.accent} />
        <T style={{ flex: 1 }} color={full ? '#12160A' : c.ink}>{g.label}{g.id === 'practice' && !paid && !full ? ` (${Math.round(got.practice * 5)} so far)` : ''}</T>
        <T kind="label" color={full ? '#12160A' : c.muted}>{paid ? 'Collected' : full ? `Collect +${GOAL_XP}` : `+${GOAL_XP}`}</T>
      </Pressable> })}
  </Card>
}
