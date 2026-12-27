import { Avatar } from '../../src/features/Avatar'
import { StreakCard } from '../../src/features/Streak'
import { LearnedLine } from '../../src/features/Learned'
import { useEffect, useState } from 'react'
import { useRouter } from 'expo-router'
import { Image, View } from 'react-native'
import Svg, { Line, Path } from 'react-native-svg'
import { PHRASES, SCENE_IDS, SCENES } from '../../src/content/phrases'
import { dayKey, type Attempt } from '../../src/core/data'
import { topWords, trace } from '../../src/core/learn'
import { calendar, calibration, curve, dayParts, evaluate, forecast, forgetting, hardest, lastDays, mixups } from '../../src/core/insights'
import { fits } from '../../src/core/identify'
import { LANGUAGES } from '../../src/core/places'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Check, Field, Grid, Note, Row, Screen, T, Tabs, useLayout } from '../../src/design/ui'
import { canSaveImage, cardText, copyText, drawCard, saveImage, shareCard } from '../../src/platform/share'
import { FIRST_ANIMAL } from '../../src/core/animals'
import { portrait } from '../../src/features/Creature'
import { MASTERED, useApp } from '../../src/state'

const TABS = [['now', 'Overview', 'home'], ['when', 'Habits', 'calendar'], ['memory', 'Memory', 'zap'], ['model', 'Accuracy', 'target'], ['share', 'Share', 'share']] as const
type Tab = (typeof TABS)[number][0]

export default function Progress() {
  const [tab, setTab] = useState<Tab>('now')
  const app = useApp(), router=useRouter()
  const c = useTheme()
  const { content } = useLayout()
  const [title, setTitle] = useState('')
  const [withStreak, setWithStreak] = useState(true)
  const [image, setImage] = useState('')
  const [note, setNote] = useState('')
  const mine = app.data.attempts.filter(a => a.lang === app.lang)
  const solo = mine.filter(a => a.correct && !a.assisted).length
  const language = LANGUAGES[app.lang]
  const now = new Date(), monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  const { avatar, animal } = app.data.profile
  const [portraitSrc, setPortrait] = useState('')
  useEffect(() => { if (tab === 'share' && !avatar) void portrait(animal ?? FIRST_ANIMAL).then(setPortrait, () => {}) }, [tab, avatar, animal])
  const facts = {
    title: title.trim() || `I am learning ${language}`,
    stats: [[String(app.introduced), 'phrases practiced'], [String(solo), 'from memory'], [String(app.mastered), 'solid']] as [string, string][],
    streak: withStreak ? app.streak : 0,
    week: Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return withStreak && app.activeDays.has(dayKey(d.getTime())) }),
    avatar: avatar || portraitSrc || undefined,
  }
  // The picture is ready before Share is tapped, so sharing starts at once.
  useEffect(() => {
    if (tab !== 'share' || !canSaveImage || !app.introduced) return
    let old = false
    const wait = setTimeout(() => void drawCard(facts).then(i => { if (!old) setImage(i) }, () => setNote('Could not draw the card.')), 250)
    return () => { old = true; clearTimeout(wait) }
  }, [tab, facts.title, facts.avatar, withStreak, app.lang, app.introduced])
  /** `part` lights that share of the dots along the bottom. */
  const stat = (value: number, label: string, tone: 'rose' | 'blue' | 'aqua' | 'violet', part: number, sub: string) => <Card key={label} tone="base" style={{ flexGrow: 1, flexBasis: content >= 820 ? '22%' : '46%', minWidth: 0, minHeight: 142, padding: content < 420 ? 14 : 20, justifyContent: 'space-between' }}>
    <T kind="label" lines={1}>{label}</T>
    <T kind="title" color={tone==='blue'?c.blue:c.accent}>{value}{label==='Percent right'?'%':''}</T>
    <T kind="small">{sub}</T>
    {['Phrases tried','Estimated solid','Due for review','Percent right','Active days'].includes(label) && <Bar label={label} value={Math.min(1,part)} />}
  </Card>
  const unaided = mine.filter(a => !a.assisted), memory = unaided.length ? Math.round(solo / unaided.length * 100) : 0
  const days = lastDays(mine, Date.now(), 14), active = days.filter(d => d.total).length, week = days.slice(7).reduce((n, d) => n + d.total, 0), before = days.slice(0, 7).reduce((n, d) => n + d.total, 0)
  const share = `${cardText(facts)} @SarvamAI @SarvamForDevs #SarvamYearEndHackathon`
  return (
    <Screen width={1080} title="Progress" lead={`${language}, counted from your own practice`}>
      <Tabs label="Kinds of analytics" options={TABS} value={tab} onChange={setTab} />
      {tab === 'now' && <>
      <StreakCard />
      <Card tone="aqua"><Row>
        <Avatar name="Your guide" animal={app.data.profile.animal} size={76} />
        <View style={{flex:1,minWidth:160,gap:5}}><T kind="heading">{week ? week+' answers this week' : 'Your next five minutes'}</T>
        <T kind="small">{week ? (week===before?'Same as last week':Math.abs(week-before)+(week>before?' more':' fewer')+' than last week') : 'Try a short lesson to start your weekly chart.'}</T></View>
        <Button kind="primary" icon="play" label={app.dueCount?'Review phrases':'Practise'} onPress={()=>router.push('/app/learn')} />
      </Row>
      <View style={{flexDirection:'row',gap:6,alignItems:'flex-end',height:92}}>{days.map((day,i)=><View key={day.day} accessibilityLabel={day.day+', '+day.total+' answers'} style={{flex:1,gap:4}}>
        <View style={{height:3+62*day.total/Math.max(1,...days.map(d=>d.total)),backgroundColor:day.total?(i<7?'#38A3A5':c.accent):c.rim,borderRadius:4}}/>
        <T center kind="small">{day.day.slice(-2)}</T></View>)}</View></Card>
      <Row style={{ alignItems: 'stretch', gap: 12 }}>
        {stat(app.introduced, 'Phrases tried', 'blue', app.introduced / PHRASES.length, `of ${PHRASES.length}`)}
        {stat(app.mastered, 'Estimated solid', 'aqua', app.mastered / PHRASES.length, `at ${MASTERED * 100}% or more`)}
        {stat(app.dueCount, 'Due for review', 'violet', app.dueCount / Math.max(1, app.introduced), app.dueCount ? 'tried, not solid yet' : 'nothing waiting')}
        {stat(memory, 'Percent right', 'rose', memory / 100, `${solo} of ${unaided.length} without help`)}
      </Row>
      </>}
      {!mine.length && tab !== 'share' && <Card tone="soft"><T>Complete a lesson and this fills with your own numbers.</T></Card>}
      <Insights tab={tab} attempts={mine} words={Object.fromEntries(Object.entries(app.data.words[app.lang] ?? {}).filter(([w]) => fits(app.lang, w)))} estimates={Object.entries(app.data.skills).filter(([k]) => k.startsWith(app.lang + ':')).map(([, v]) => v.p)} due={app.dueCount} />
      {tab === 'now' && <LearnedLine />}
      {tab === 'memory' && <Card>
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
      </Card>}
      {tab === 'share' && !app.introduced && <Card><T>Practice one phrase and your card is ready to share.</T></Card>}
      {tab === 'share' && app.introduced > 0 && <Card>
        <T kind="heading">Share card</T>
        <T kind="small">Only the lines you see here go on it. Nothing is posted for you.</T>
        <Field label="Headline" value={title} onChangeText={t => { setTitle(t); setImage('') }} maxLength={60} placeholder={`I am learning ${language}`} />
        <Check label="Include my streak" checked={withStreak} onPress={() => { setWithStreak(!withStreak); setImage('') }} />
        {image ? <Image source={{ uri: image }} accessibilityLabel={share} style={{ width: '100%', maxWidth: 360, aspectRatio: 9 / 16, alignSelf: 'center', borderRadius: 16 }} /> : null}
        <View testID="story-actions" style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center'}}>
          {image ? <Button kind="primary" icon="share" label="Share" onPress={() => void shareCard(facts, image).then(how => setNote(how === 'saved' ? 'This browser cannot hand the picture to another app, so it was saved. Add it to your story from your photos.' : how === 'shared' ? 'Shared.' : ''), () => setNote('Sharing did not work. Save the image instead.'))} /> : null}
          {image ? <Button icon="download" label="Save for Instagram Story" onPress={() => void saveImage(image)} /> : null}
          <Button icon={canSaveImage ? 'copy' : 'share'} label={canSaveImage ? 'Copy post text' : 'Share post text'} onPress={() => void copyText(share).then(() => setNote(canSaveImage ? 'Copied.' : ''))} />
        </View>
        <Note text={note} />
      </Card>}
    </Screen>)
}

/** One line per row: a name, a bar and the figure behind it. */
function Bars({ rows, empty }: { rows: { label: string; rate: number | null; right: number; n: number }[]; empty: string }) {
  return rows.some(r => r.n) ? <View style={{ gap: 12 }}>{rows.map(r => <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <T kind="small" style={{ width: 92 }}>{r.label}</T><Bar value={r.rate ?? 0} label={r.label} /><T kind="small" style={{ width: 74, textAlign: 'right' }}>{r.n ? `${Math.round(r.rate! * 100)}% of ${r.n}` : 'no data'}</T>
  </View>)}</View> : <T kind="small">{empty}</T>
}

function Insights({ tab, attempts, words, estimates, due }: { tab: Tab; attempts: Attempt[]; words: Record<string, number>; estimates: number[]; due: number }) {
  const router = useRouter()
  const [wide, setWide] = useState(0)
  const weeks = calendar(attempts, Date.now()), most = Math.max(1, ...weeks.flat().map(d => d?.total ?? 0))
  const line = curve(attempts), ahead = forecast(estimates, MASTERED, p => trace(p, true), attempts, Date.now())
  const hard = hardest(attempts), gaps = forgetting(attempts), parts = dayParts(attempts), trust = calibration(attempts)
  const best = parts.filter(p => p.n >= 5).sort((a, b) => b.rate! - a.rate!)[0]
  const fades = gaps.slice(1).find((g, i) => g.n >= 3 && gaps[i]!.n >= 3 && g.rate! < gaps[i]!.rate! - .15)
  const c = useTheme()
  const days = lastDays(attempts, Date.now(), 14)
  const alone = lastDays(attempts.filter(a => !a.assisted), Date.now(), 14).map((d, i) => ({ ...d, active: !!days[i]!.total }))
  const week = (start:number) => alone.slice(start,start+7).reduce((a,d)=>({days:a.days+Number(d.active),total:a.total+d.total,right:a.right+d.right}),{days:0,total:0,right:0})
  const current = week(7), previous = week(0)
  const top = Math.max(1, ...days.map(d => d.total))
  const m = evaluate(attempts)
  const mixed = mixups(attempts)
  const heard = topWords(words)
  const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`)
  const cell = (n: number, label: string, good: boolean) => <View style={{ flex: 1, minHeight: 78, borderRadius: 16, padding: 10, justifyContent: 'center', alignItems: 'center', backgroundColor: good ? c.tint : c.soft }}>
    <T kind="heading">{n}</T><T kind="small" center>{label}</T></View>
  if (tab === 'share') return null
  if (tab === 'now') return <>
    <Card tone="soft">
      <T kind="heading">What to do next</T>
      <T>{due ? `${due} phrase${due === 1 ? ' is' : 's are'} waiting for review.` : 'Nothing is waiting for review.'}{hard[0] ? ` “${PHRASES.find(p => p.id === hard[0]!.id)?.en}” trips you up most.` : ''}{fades ? ` Your recall drops after ${fades.label.toLowerCase()}, so review sooner than that.` : ''}{best ? ` You answer best in the ${best.label.toLowerCase()}.` : ''}</T>
      <Row><Button kind="primary" icon="play" label={due ? 'Review now' : 'Practice'} onPress={() => router.push('/app/learn')} /><Button icon="bookmark" label="Phrasebook" onPress={() => router.push('/app/phrasebook')} /></Row>
    </Card>
    <Grid each={260}>
    <Card>
      <T kind="heading">Hardest phrases</T>
      {hard.map(h => <View key={h.id} style={{ flexDirection: 'row', gap: 12, minHeight: 34, alignItems: 'center' }}><T style={{ flex: 1 }} lines={1}>{PHRASES.find(p => p.id === h.id)?.en ?? h.id}</T><T kind="small">{h.right} of {h.n} right</T></View>)}
      {!hard.length && <T kind="small">None yet. A phrase shows here after two tries with a miss.</T>}
    </Card>
    <Card>
      <T kind="heading">Recent practice</T>
      {attempts.slice(-6).reverse().map(a => <View key={a.at + a.id} style={{ flexDirection: 'row', gap: 12, minHeight: 32, alignItems: 'center' }}><T style={{ flex: 1 }} lines={1}>{PHRASES.find(p => p.id === a.id)?.en ?? a.id}</T><T kind="small">{a.assisted ? 'with help' : a.correct ? 'from memory' : 'missed'}</T></View>)}
      {!attempts.length && <T kind="small">Your last answers appear here.</T>}
    </Card>
    </Grid>
  </>
  if (tab === 'when') return <>
    <Grid each={260}>
    <Card>
      <T kind="heading">Practice calendar</T>
      <View accessible accessibilityLabel={`Practice on ${weeks.flat().filter(d => d?.total).length} days in the last 16 weeks`} style={{ flexDirection: 'row', gap: 3 }}>
        {weeks.map((w, i) => <View key={i} style={{ flex: 1, gap: 3 }}>{w.map((d, k) => <View key={k} {...(d ? { title: `${d.day}: ${d.total} answers` } as object : {})} style={{ aspectRatio: 1, borderRadius: 3, backgroundColor: !d ? 'transparent' : d.total ? c.accent : c.soft, opacity: d?.total ? .35 + .65 * d.total / most : 1 }} />)}</View>)}
      </View>
      <T kind="small">Each square is a day, Monday at the top. Brighter means more answers. The last 16 weeks.</T>
    </Card>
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
      <T kind="heading">Weekly comparison</T>
      {[current,previous].map((w,i)=><View key={i} style={{gap:7}}>
        <T kind="label">{i?'Previous 7 days':'Last 7 days'} · {w.days} active days</T>
        <Bar label="Recall" value={w.total?w.right/w.total:0}/>
        <T kind="small">{w.right} of {w.total} correct without help · {pct(w.total?w.right/w.total:null)}</T>
      </View>)}
    </Card>
    <Card>
      <T kind="heading">Best time of day</T>
      <Bars rows={parts} empty="Appears after your first answers." />
      <T kind="small">{best ? `Best so far: ${best.label.toLowerCase()}.` : 'Needs at least 5 answers in one part of the day.'}</T>
    </Card>
    </Grid>
  </>
  if (tab === 'memory') return <>
    <Grid each={260}>
    <Card>
      <T kind="heading">Learning curve</T>
      <View onLayout={e => setWide(e.nativeEvent.layout.width)} accessible accessibilityLabel={line.length ? `Now ${pct(line.at(-1)!)} right over the last 10 answers` : 'Not enough answers yet'} style={{ height: 130 }}>
        {wide > 0 && line.length > 1 && <Svg width={wide} height={130}>
          {[0, .5, 1].map(v => <Line key={v} x1={0} x2={wide} y1={124 - v * 116} y2={124 - v * 116} stroke={c.line} strokeWidth={1} />)}
          <Path d={line.map((v, i) => `${i ? 'L' : 'M'}${(i / (line.length - 1) * (wide - 6) + 3).toFixed(1)} ${(124 - v * 116).toFixed(1)}`).join('')} stroke={c.accent} strokeWidth={2} fill="none" strokeLinejoin="round" />
        </Svg>}
      </View>
      <T kind="small">{line.length > 1 ? `Share right over your last 10 unaided answers. It was ${pct(line[0]!)} and is now ${pct(line.at(-1)!)}. The lines mark 0, 50 and 100%.` : 'Appears after 11 answers without help.'}</T>
    </Card>
    <Card>
      <T kind="heading">How long you remember</T>
      <Bars rows={gaps} empty="Appears once you practice the same phrase twice." />
      <T kind="small">Share right by the time since you last practiced that phrase.</T>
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
    <Card>
      <T kind="heading">Road to solid</T>
      <T kind="title">{ahead.days === null || !ahead.answers ? '–' : `${ahead.days} day${ahead.days === 1 ? '' : 's'}`}</T>
      <T>{!estimates.length ? 'Practice a phrase to see how far it is from solid.' : !ahead.answers ? 'Everything you have tried is solid.' : `About ${ahead.answers} right answers left for the phrases you have started.`}</T>
      <T kind="small">{ahead.days !== null && ahead.answers ? `At your pace of ${ahead.perDay.toFixed(1)} right answers a day, if each new answer is right. A rough guide.` : 'Uses your pace over the last 14 days.'}</T>
    </Card>
    <Card>
      <T kind="heading">Phrases you mix up</T>
      {mixed.map(x => <T key={x.key} kind="small" color={c.ink}>“{PHRASES.find(p => p.id === x.asked)?.en}” taken for “{PHRASES.find(p => p.id === x.picked)?.en}” · {x.times}×</T>)}
      {!mixed.length && <T kind="small">No mix-ups yet.</T>}
    </Card>
    <Card>
      <T kind="heading">Words you hear most</T>
      <T>{heard.map(w => Array.isArray(w) ? `${w[0]} (${w[1]})` : typeof w === 'string' ? w : Object.values(w).join(' ')).join(' · ') || 'Record something in Listen to fill this.'}</T>
    </Card>
    </Grid>
  </>
  return <>
    <Grid each={260}>
    <Card>
      <T kind="heading">Can you trust the estimate?</T>
      <Bars rows={trust} empty="Appears after your first answers." />
      <T kind="small">Left: what the model expected before you answered. Right: how often you were right. The closer they are, the better.</T>
    </Card>
    <Card style={{flexGrow:1}}>
      <T kind="heading">Prediction accuracy</T>
      <T kind="small">Before each answer the model expects a hit (estimate 50% or more) or a miss. This compares that with what happened, over {m.n} answers.</T>
      <Row style={{ flexWrap: 'nowrap', alignItems: 'stretch' }}>{cell(m.tp, 'expected right, was right', true)}{cell(m.fp, 'expected right, missed', false)}</Row>
      <Row style={{ flexWrap: 'nowrap', alignItems: 'stretch' }}>{cell(m.fn, 'expected miss, was right', false)}{cell(m.tn, 'expected miss, missed', true)}</Row>
      <T>Accuracy {pct(m.accuracy)} · Precision {pct(m.precision)} · Recall {pct(m.recall)} · F1 {pct(m.f1)}</T>
      <T kind="small">Brier score {m.brier === null ? '–' : m.brier.toFixed(2)} (0 is perfect).</T>
    </Card>
    </Grid>
  </>
}
