import { useState } from 'react'
import { View } from 'react-native'
import { PACKS, PHRASES } from '../content/phrases'
import { nameOf } from '../core/languages'
import { isLang, LANGUAGES, type Lang } from '../core/places'
import { Bar, Button, Card, Field, Note, Row, T } from '../design/ui'
import { play } from '../platform/sound'
import type { FeedView } from '../providers/social'
import { useApp } from '../state'
import { Stage } from './Stage'
import type { Action } from '../../worker/social'

type Duel = FeedView['duels'][number]
const shuffle = <X,>(x: X[]) => x.map(v => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(p => p[1])
const playable = (lang: string, ids: string[]) => isLang(lang) && ids.every(id => PACKS[lang]?.[id] && PHRASES.some(p => p.id === id))

/** Five phrases, four meanings each. */
function Round({ lang, ids, onDone }: { lang: Lang; ids: string[]; onDone: (score: number) => void }) {
  const [quiz] = useState(() => ids.map(id => {
    const right = PHRASES.find(p => p.id === id)!
    return { right, options: shuffle([right, ...shuffle(PHRASES.filter(p => p.id !== id)).slice(0, 3)]) }
  }))
  const [at, setAt] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState('')
  const q = quiz[at]!, line = PACKS[lang]![q.right.id]!
  const next = () => { if (at + 1 === quiz.length) { play('done'); onDone(score) } else { setAt(at + 1); setPicked('') } }
  return <Card>
    <Row><Bar value={at / quiz.length} label="Questions answered" /><T kind="small">{at + 1} of {quiz.length}</T></Row>
    <T kind="small">{LANGUAGES[lang]}. What does it mean?</T>
    <T kind="title" style={{ lineHeight: 58 }}>{line.native}</T>
    {line.roman !== line.native && <T kind="small">{line.roman}</T>}
    {q.options.map(o => <Button key={o.id} label={o.en} disabled={!!picked && o.id !== picked && o.id !== q.right.id} selected={!!picked && o.id === q.right.id}
      onPress={() => { if (picked) return; const ok = o.id === q.right.id; play(ok ? 'right' : 'wrong'); setPicked(o.id); if (ok) setScore(score + 1) }} />)}
    {!!picked && <><Note text={picked === q.right.id ? 'Correct.' : `It means "${q.right.en}".`} bad={picked !== q.right.id} /><Button kind="primary" label={at + 1 === quiz.length ? 'Finish' : 'Next'} onPress={next} /></>}
  </Card>
}

/** Said in whole units, because a challenge lasts days. */
export const timeLeft = (ends: number, now = Date.now()) => { const h = Math.ceil((ends - now) / 3_600_000); return h <= 0 ? 'Closed' : h < 48 ? `${h} hour${h === 1 ? '' : 's'} left` : `${Math.round(h / 24)} days left` }
/** Yours to answer first, then anyone's, then what is done. */
export const rank = (d: Duel) => (d.over ? 4 : d.mine || d.played ? 3 : d.forMe ? 0 : 1)
const outcome = (me: number, them: number) => (me > them ? 'You won' : me < them ? 'They won' : 'A draw')

export function Challenges({ duels, busy, send }: { duels?: Duel[]; busy: boolean; send: (a: Omit<Action, 'handle'>, done?: string) => Promise<boolean> }) {
  const app = useApp()
  const [rival, setRival] = useState('')
  const [days, setDays] = useState(3)
  const [round, setRound] = useState<{ duel?: Duel; lang: Lang; ids: string[] }>()
  /** A finished round that is not on the server yet, so a lost connection does not lose the score. */
  const [ready, setReady] = useState<{ action: Omit<Action, 'handle'>; score: number }>()
  const pack = PHRASES.filter(p => PACKS[app.lang]?.[p.id])
  const start = () => setRound({ lang: app.lang, ids: shuffle(pack).slice(0, 5).map(p => p.id) })
  if (round) return <Stage onClose={() => setRound(undefined)}><Button kind="plain" icon="x" label="Leave this round" onPress={() => setRound(undefined)} style={{ alignSelf: 'flex-start' }} /><Round key={round.ids.join()} lang={round.lang} ids={round.ids} onDone={score => {
    setReady({ score, action: round.duel ? { type: 'answer', id: round.duel.id, score } : { type: 'challenge', to: rival.trim(), lang: round.lang, ids: round.ids, score } })
    setRound(undefined)
  }} /></Stage>
  return <>
    {ready ? <Card>
      <T kind="title">{ready.score} of 5</T>
      {ready.action.type === 'challenge' && <Field label="Who should try to beat it?" value={rival} onChangeText={setRival} maxLength={25} autoCapitalize="none" placeholder="@handle, or empty for everyone" />}
      {ready.action.type === 'challenge' && <Row><T kind="small">Open for</T>{[1, 3, 7].map(n => <Button key={n} label={n === 1 ? '1 day' : `${n} days`} selected={days === n} onPress={() => setDays(n)} />)}</Row>}
      <Row>
        <Button kind="primary" disabled={busy} label={busy ? 'Sending…' : ready.action.type === 'answer' ? 'Send my score' : rival.trim() ? 'Send the challenge' : 'Challenge everyone'} onPress={() => void send(ready.action.type === 'challenge' ? { ...ready.action, to: rival.trim(), days } : ready.action, ready.action.type === 'answer' ? 'Your score is in.' : 'Challenge sent.').then(ok => { if (ok) { setReady(undefined); setRival('') } })} />
        <Button label="Discard" disabled={busy} onPress={() => setReady(undefined)} />
      </Row>
      <T kind="small">Shares your handle, the five phrases and your score.</T>
    </Card> : <Card>
      <T kind="heading">Play against someone</T>
      <T>Answer five {LANGUAGES[app.lang]} phrases, then send them to one person or to everyone. They see your score only after they play.</T>
      {pack.length >= 5 ? <Button kind="primary" icon="play" label="Start" onPress={start} /> : <Note text={`There are no built-in ${LANGUAGES[app.lang]} phrases to play with yet. Choose another language in Places and languages.`} />}
    </Card>}
    <T kind="heading">Open matches</T>
    {duels?.length === 0 && <T kind="small">No open matches. Send the first one.</T>}
    {[...(duels ?? [])].sort((a, b) => rank(a) - rank(b) || a.ends - b.ends).map(d => {
      const mine = d.answers.find(a => a.mine)
      return <Card key={d.id}>
        <Row style={{ justifyContent: 'space-between' }}><T kind="strong">{d.mine ? 'You' : `@${d.by}`} challenged {d.forMe ? 'you' : d.to ? `@${d.to}` : 'everyone'}</T><T kind="small">{nameOf(d.lang) ?? d.lang} · {d.count} played · {timeLeft(d.ends)}</T></Row>
        {mine && d.score !== null && <T kind="heading">{outcome(mine.score, d.score)}, {mine.score} to {d.score}</T>}
        {d.mine && <T kind="small">You scored {d.score} of 5.</T>}
        {d.answers.filter(a => !a.mine).map((a, i) => <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T kind="small">@{a.by}</T><T kind="small">{a.score} of 5</T></View>)}
        {!d.mine && !d.played && !d.over && (playable(d.lang, d.ids) ? <Button kind="primary" icon="play" label="Play" disabled={busy || !!ready} onPress={() => setRound({ duel: d, lang: d.lang as Lang, ids: d.ids })} /> : <T kind="small">This one needs a newer version of eaves.</T>)}
      </Card>
    })}
  </>
}
