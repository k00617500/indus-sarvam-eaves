import { useState } from 'react'
import { Image, View } from 'react-native'
import { PHRASES, SCENE_IDS, SCENES } from '../../src/content/phrases'
import { dayKey, type Attempt } from '../../src/core/data'
import { topWords } from '../../src/core/learn'
import { evaluate, lastDays, mixups } from '../../src/core/insights'
import { LANGUAGES } from '../../src/core/places'
import { useTheme } from '../../src/design/theme'
import { DotNumber } from '../../src/design/DotNumber'
import { Bar, Button, Card, Check, Field, Grid, Note, Row, Screen, T, useLayout } from '../../src/design/ui'
import { canSaveImage, copyText, drawCard, saveImage, shareCard } from '../../src/platform/share'
import { MASTERED, useApp } from '../../src/state'

export default function Progress() {
  const app = useApp()
  const c = useTheme()
  const { content } = useLayout()
  const [title, setTitle] = useState('')
  const [withStreak, setWithStreak] = useState(true)
  const [image, setImage] = useState('')
  const [note, setNote] = useState('')
  const mine = app.data.attempts.filter(a => a.lang === app.lang)
  const solo = mine.filter(a => a.correct && !a.assisted).length
  const language = LANGUAGES[app.lang]
  const facts = {
    title: title.trim() || `I am learning ${language}`,
    lines: [`${app.introduced} phrases practised`, `${solo} answers from memory`, `${app.mastered} phrases estimated as solid`, ...(withStreak && app.streak > 1 ? [`${app.streak} days in a row`] : [])],
  }
  /** `part` lights that share of the dots along the bottom. */
  const stat = (value: number, label: string, tone: 'rose' | 'blue' | 'aqua' | 'violet', part: number) => <Card tone={tone} style={{ flexGrow: 1, flexBasis: content >= 820 ? '22%' : '46%', minWidth:0, minHeight: 156, padding: content < 420 ? 12 : 20, justifyContent: 'space-between' }}>
    <T kind="label">{label}</T>
    <DotNumber value={value} label={label} color={c.ink} />
    <View aria-hidden style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 8 }}>
      {Array.from({ length: 14 }, (_, i) => { const on = i < (part > 0 ? Math.max(1, Math.floor(Math.min(1, part) * 14)) : 0); return <View key={i} style={{ width: on ? 6 : 3, height: on ? 6 : 3, borderRadius: 3, backgroundColor: on ? c.accent : c.muted, opacity: on ? 1 : .5 }} /> })}
    </View>
  </Card>
  const share = `${facts.title}. ${facts.lines.join(', ')}. @SarvamAI @SarvamForDevs #SarvamYearEndHackathon`
  return (
    <Screen width={1080} title="Progress" lead={`${language}, counted from your own practice`}>
      <Row style={{ alignItems: 'stretch', gap: 12 }}>
        {stat(app.introduced, 'Phrases tried', 'blue', app.introduced / PHRASES.length)}
        {stat(app.mastered, 'Estimated solid', 'aqua', app.mastered / PHRASES.length)}
        {stat(app.dueCount, 'Due for review', 'violet', app.dueCount / Math.max(1, app.introduced))}
        {stat(app.streak, 'Day streak', 'rose', app.streak / 14)}
      </Row>
      {!mine.length && <Card tone="soft"><T>Complete a lesson to see your recall rate and compare your weeks.</T></Card>}
      <Insights attempts={mine} words={app.data.words[app.lang] ?? {}} />
      <Card>
        <T kind="heading">By scene</T>
        {(() => {
          // The model's starting guess is not progress, so a phrase counts only once it has been tried.
          const rows = SCENE_IDS.map(s => {
            const list = PHRASES.filter(p => p.scene === s)
            const avg = (mode: 'recognise' | 'produce') => list.reduce((a, p) => a + (app.data.skills[`${app.lang}:${p.id}:${mode}`]?.p ?? 0), 0) / list.length
            return { s, say: avg('produce'), know: avg('recognise') }
          })
          const untried = rows.filter(r => !r.say && !r.know)
          return <>
            <Grid>{rows.filter(r => r.say || r.know).map(r => <View key={r.s} style={{ gap: 4 }}>
              <T>{SCENES[r.s]}</T>
              <Row><T kind="small" style={{ width: 82 }}>Say it</T><Bar value={r.say} label={`${SCENES[r.s]}, say it`} /></Row>
              <Row><T kind="small" style={{ width: 82 }}>Understand</T><Bar value={r.know} label={`${SCENES[r.s]}, understand`} /></Row>
            </View>)}</Grid>
            {untried.length > 0 && <T kind="small">Not tried yet: {untried.map(r => SCENES[r.s]).join(', ')}.</T>}
          </>
        })()}
        <T kind="small">Estimates use Bayesian Knowledge Tracing with assumed settings. A phrase counts as solid at {MASTERED * 100}%.</T>
      </Card>
      {mine.length > 0 && <Card>
        <T kind="heading">Recent practice</T>
        {mine.slice(-6).reverse().map(a => <T key={a.at + a.id} kind="small" color={c.ink}>
          {dayKey(a.at)} · {PHRASES.find(p => p.id === a.id)?.en ?? a.id} · {a.assisted ? 'with help' : a.correct ? 'from memory' : 'missed'}
        </T>)}
      </Card>}
      {app.introduced > 0 && <Card>
        <T kind="heading">Share card</T>
        <T kind="small">Only the lines you see here go on it. Nothing is posted for you.</T>
        <Field label="Headline" value={title} onChangeText={t => { setTitle(t); setImage('') }} maxLength={60} placeholder={`I am learning ${language}`} />
        <Check label="Include my streak" checked={withStreak} onPress={() => { setWithStreak(!withStreak); setImage('') }} />
        {canSaveImage && <Button icon="image" label="Preview card" onPress={() => void drawCard(facts).then(setImage, () => setNote('Could not draw the card.'))} />}
        {image ? <Image source={{ uri: image }} accessibilityLabel={share} style={{ width: '100%', maxWidth: 360, aspectRatio: 0.8, alignSelf: 'center', borderRadius: 16 }} /> : null}
        <Row>
          {image ? <Button kind="primary" icon="share" label="Share" onPress={() => void shareCard(facts, image).catch(() => setNote('Sharing was canceled.'))} /> : null}
          {image ? <Button icon="download" label="Save image" onPress={() => void saveImage(image)} /> : null}
          <Button icon={canSaveImage ? 'copy' : 'share'} label={canSaveImage ? 'Copy post text' : 'Share post text'} onPress={() => void copyText(share).then(() => setNote(canSaveImage ? 'Copied.' : ''))} />
        </Row>
        <Note text={note} />
      </Card>}
    </Screen>)
}

function Insights({ attempts, words }: { attempts: Attempt[]; words: Record<string, number> }) {
  const c = useTheme()
  const days = lastDays(attempts, Date.now(), 14)
  const week = (start:number) => days.slice(start,start+7).reduce((a,d)=>({days:a.days+Number(!!d.total),total:a.total+d.total,right:a.right+d.right}),{days:0,total:0,right:0})
  const current = week(7), previous = week(0)
  const top = Math.max(1, ...days.map(d => d.total))
  const m = evaluate(attempts)
  const mixed = mixups(attempts)
  const heard = topWords(words)
  const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`)
  const cell = (n: number, label: string, good: boolean) => <View style={{ flex: 1, minHeight: 78, borderRadius: 16, padding: 10, justifyContent: 'center', alignItems: 'center', backgroundColor: good ? c.tint : c.soft }}>
    <T kind="heading">{n}</T><T kind="small" center>{label}</T></View>
  return <>
    <Grid>
    <Card style={{flexGrow:1}}>
      <T kind="heading">Answers, last 14 days</T>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 120 }}>
        {days.map(d => <View key={d.day} accessible accessibilityLabel={`${d.day}: ${d.right} right of ${d.total}`} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
          <View style={{ height: 3, borderRadius: 2, backgroundColor: c.line, marginBottom: 2 }} />
          <View style={{ height: `${d.total / top * 90}%`, borderRadius: 4, overflow: 'hidden', backgroundColor: c.line, justifyContent: 'flex-end' }}>
            <View style={{ height: `${d.total ? d.right / d.total * 100 : 0}%`, backgroundColor: c.accent }} />
          </View>
        </View>)}
      </View>
      <Row style={{ justifyContent: 'space-between' }}><T kind="small">{days[0]!.day.slice(5)}</T><T kind="small">{days.at(-1)!.day.slice(5)}</T></Row>
      <T kind="small">Bar height is answers that day. The filled part is what you got right. {attempts.filter(a => a.correct && !a.assisted).length} of {attempts.length} right without help.</T>
    </Card>
    <Card style={{flexGrow:1}}>
      <T kind="heading">Prediction accuracy</T>
      <T kind="small">Before each answer the model expects a hit (estimate 50% or more) or a miss. This compares that with what happened, over {m.n} answers.</T>
      <Row style={{ flexWrap: 'nowrap', alignItems: 'stretch' }}>{cell(m.tp, 'expected right, was right', true)}{cell(m.fp, 'expected right, missed', false)}</Row>
      <Row style={{ flexWrap: 'nowrap', alignItems: 'stretch' }}>{cell(m.fn, 'expected miss, was right', false)}{cell(m.tn, 'expected miss, missed', true)}</Row>
      <T>Accuracy {pct(m.accuracy)} · Precision {pct(m.precision)} · Recall {pct(m.recall)} · F1 {pct(m.f1)}</T>
      <T kind="small">Brier score {m.brier === null ? '–' : m.brier.toFixed(2)} (0 is perfect).</T>
    </Card>
    <Card style={{flexGrow:1}}>
      <T kind="heading">Weekly comparison</T>
      {[current,previous].map((w,i)=><View key={i} style={{gap:7}}>
        <T kind="label">{i?'Previous 7 days':'Last 7 days'} · {w.days} active days</T>
        <Bar label="Recall" value={w.total?w.right/w.total:0}/>
        <T kind="small">{w.right} of {w.total} correct without help · {pct(w.total?w.right/w.total:null)}</T>
      </View>)}
    </Card>
    <Card style={{flexGrow:1}}>
      <T kind="heading">Recall by skill</T>
      {(['recognise','produce'] as const).map(mode=>{
        const rows=attempts.filter(a=>a.mode===mode && !a.assisted)
        const correct=rows.filter(a=>a.correct).length
        return <View key={mode} style={{gap:7}}><T kind="label">{mode==='produce'?'Speaking':'Understanding'} · {pct(rows.length?correct/rows.length:null)}</T>
          <Bar label={mode} value={rows.length?correct/rows.length:0}/><T kind="small">{correct} correct in {rows.length} unaided attempts</T></View>
      })}
    </Card>
    </Grid>
    {mixed.length > 0 && <Card>
      <T kind="heading">Phrases you mix up</T>
      {mixed.map(x => <T key={x.key} kind="small" color={c.ink}>“{PHRASES.find(p => p.id === x.asked)?.en}” taken for “{PHRASES.find(p => p.id === x.picked)?.en}” · {x.times}×</T>)}
    </Card>}
    {heard.length > 0 && <Card>
      <T kind="heading">Words you hear most</T>
      <T>{heard.map(w => Array.isArray(w) ? `${w[0]} (${w[1]})` : typeof w === 'string' ? w : Object.values(w).join(' ')).join(' · ')}</T>
    </Card>}
  </>
}
