import { useState } from 'react'
import { View } from 'react-native'
import { dailyQuiz, daysLeft, earn } from '../core/daily'
import { dayKey } from '../core/data'
import { FIRST_ANIMAL } from '../core/animals'
import { LANGUAGES } from '../core/places'
import { PACKS } from '../content/phrases'
import { useTheme } from '../design/theme'
import { Button, Card, Row, T, Note } from '../design/ui'
import { useApp } from '../state'
import { Creature } from './Creature'
import { Play, type Run } from './Ladder'
import { Stage } from './Stage'

const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
/** The same questions for everyone learning this language today. The first finished try counts. */
export function Daily({ start, onStart, onEnd, onShare, sharing, note }: { start: boolean; onStart: () => void; onEnd: () => void; onShare: () => void; sharing: boolean; note?: string }) {
  const app = useApp()
  const c = useTheme()
  /** A message from before this run, which is not about it. */
  const [stale, setStale] = useState(note)
  const [end, setEnd] = useState<Run>()
  const [day] = useState(() => dayKey(Date.now()))
  const [quiz] = useState(() => dailyQuiz(app.lang, day, app.data.book))
  const best = app.data.days[day]?.best, animal = app.data.profile.animal ?? FIRST_ANIMAL
  const [call, setCall] = useState(0)
  if (start && !end && quiz.length) return <Stage onClose={onEnd}><Play lang={app.lang} level={7 - daysLeft(day) + 1} quiz={quiz} title="Daily challenge" onQuit={onEnd} onEnd={r => {
    setStale(note); setEnd(r); setCall(n => n + 1)
    app.update(d => { const was = d.days[day]; if (was?.best !== undefined) return {}; const days = earn(d.days, day, r.score); return { days: { ...days, [day]: { ...days[day]!, best: r.score } } } })
  }} /></Stage>
  if (end) return <Stage onClose={() => { setEnd(undefined); onEnd() }}><Card style={{ alignItems: 'center', gap: 14, paddingVertical: 28 }}>
    <Creature id={animal} size={180} call={call} onPress={() => setCall(call + 1)} />
    <T kind="title" center>{end.right === end.total ? 'Perfect day' : end.right * 2 >= end.total ? 'Well played' : 'Good try'}</T>
    <T center>{end.right} of {end.total} right · {best === end.score ? `${end.score} points for this week` : 'your first try of the day is the one that counts'}</T>
    <Row style={{ justifyContent: 'center' }}><Button kind="primary" icon="award" label={sharing ? 'Sending…' : 'Enter the tournament'} disabled={sharing} onPress={onShare} /><Button label="Done" onPress={() => { setEnd(undefined); onEnd() }} /></Row>
    <Note text={note === stale ? '' : note ?? ''} />
  </Card></Stage>
  return <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16, borderColor: best === undefined ? c.action : c.rim }}>
    <Creature id={animal} size={112} call={call} onPress={() => setCall(call + 1)} />
    <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
      <T kind="small">{NAMES[7 - daysLeft(day)]} · {LANGUAGES[app.lang]}</T><T kind="heading">{best === undefined ? 'Daily challenge' : `${best} points today`}</T>
      <T kind="small">{quiz.length ? best === undefined ? `${quiz.length} questions${PACKS[app.lang] ? ', the same for everyone' : ''}. They get harder until Sunday.` : 'A new one opens at midnight.' : `Open one ${LANGUAGES[app.lang]} lesson first, then play.`}</T>
      {quiz.length > 0 && <Button kind={best === undefined ? 'primary' : 'quiet'} icon="play" label={best === undefined ? 'Play' : 'Practice it again'} onPress={onStart} style={{ alignSelf: 'flex-start' }} />}
    </View>
  </Card>
}
