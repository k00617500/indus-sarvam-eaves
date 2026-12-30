import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'expo-router'
import { View } from 'react-native'
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import metrics from '../../src/content/metrics.json'
import { PHRASES, SCENE_IDS, SCENES, type Scene } from '../../src/content/phrases'
import { identify, type Guess } from '../../src/core/identify'
import { evaluate } from '../../src/core/insights'
import { nameOf } from '../../src/core/languages'
import { BKT, drawScenes, similarity, trace, type Draw } from '../../src/core/learn'
import { Glyph } from '../../src/design/Glyph'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Field, Grid, Row, Screen, T, Tabs, useLayout } from '../../src/design/ui'
import { Learned } from '../../src/features/Learned'
import { MASTERED, useApp } from '../../src/state'

const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`)
const one = (v: number) => `${(v * 100).toFixed(1)}%`

/** A name, a bar and the figure behind it. */
const Line1 = ({ label, value, figure, wide = 116 }: { label: string; value: number; figure: string; wide?: number }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 26 }}>
  <T kind="small" lines={1} style={{ width: wide }}>{label}</T><Bar value={value} label={label} /><T kind="small" style={{ width: 52, textAlign: 'right' }}>{figure}</T></View>

const TRY = ['Saan po ang istasyon ng tren?', 'Asa man ang estasyon sa tren?', '¿Dónde está la estación?', 'यह कितने का है?', 'Di mana stasiun kereta api?']
/** The trained language model, running on this device while you type. */
function Detector() {
  const [text, setText] = useState(TRY[0]!), [out, setOut] = useState<Guess[]>([]), [ms, setMs] = useState(0)
  useEffect(() => { let here = true; const t = performance.now(); void identify(text).then(g => { if (here) { setOut(g); setMs(performance.now() - t) } }); return () => { here = false } }, [text])
  return <Card>
    <T kind="heading">Which language is this?</T>
    <T kind="small">Naive Bayes over groups of 1 to 4 letters and whole words, trained on {metrics.language.languages} languages. It runs here as you type.</T>
    <Field label="Type anything" value={text} onChangeText={setText} />
    <Row>{TRY.map(t => <Button key={t} label={t.split(/\s+/).slice(0, 2).join(' ')} selected={t === text} onPress={() => setText(t)} />)}</Row>
    <View style={{ gap: 6, minHeight: 60 }}>{out.slice(0, 4).map(g => <Line1 key={g.code} label={nameOf(g.code) ?? g.code} value={g.share} figure={pct(g.share)} />)}{!out.length && <T kind="small">No letters yet.</T>}</View>
    <T kind="small">{out.length ? `Answered in ${Math.max(1, Math.round(ms))} ms, without the internet.` : ''}</T>
  </Card>
}

/** Bayesian Knowledge Tracing with buttons: each answer moves the estimate. */
function Tracing() {
  const c = useTheme(), app = useApp()
  const [run, setRun] = useState<boolean[]>([true, false, true]), [wide, setWide] = useState(0)
  const line = run.reduce<number[]>((a, ok) => [...a, trace(a.at(-1)!, ok)], [BKT.start]), now = line.at(-1)!
  const x = (i: number) => 8 + i / Math.max(1, line.length - 1) * (wide - 16), y = (p: number) => 134 - p * 124
  const real = Object.values(app.data.skills), tried = real.length ? real.reduce((n, s) => n + s.p, 0) / real.length : null
  return <Card>
    <T kind="heading">Do you know this phrase yet?</T>
    <T kind="small">Bayesian Knowledge Tracing. Press Right or Wrong and see how one answer changes the estimate. This demo does not touch your progress.</T>
    <View onLayout={e => setWide(e.nativeEvent.layout.width)} accessible accessibilityLabel={`Estimate ${pct(now)} after ${run.length} answers`} style={{ height: 142 }}>
      {wide > 0 && <Svg width={wide} height={142}>
        <Line x1={0} x2={wide} y1={y(MASTERED)} y2={y(MASTERED)} stroke="#57CC99" strokeDasharray="4 5" /><Line x1={0} x2={wide} y1={y(0)} y2={y(0)} stroke={c.line} />
        <Path d={line.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join('')} stroke={c.accent} strokeWidth={2} fill="none" />
        {line.map((p, i) => <Circle key={i} cx={x(i)} cy={y(p)} r={5} fill={!i ? c.muted : run[i - 1] ? '#57CC99' : c.danger} stroke={c.panel} strokeWidth={2} />)}
      </Svg>}
    </View>
    <T><T kind="strong">{pct(now)}</T> likely known. The dashed line is solid, at {pct(MASTERED)}.</T>
    <Row><Button kind="primary" icon="check" label="Right" disabled={run.length > 11} onPress={() => setRun([...run, true])} /><Button icon="x" label="Wrong" disabled={run.length > 11} onPress={() => setRun([...run, false])} /><Button kind="plain" label="Reset" onPress={() => setRun([])} /></Row>
    <T kind="small">Start {BKT.start}, learn {BKT.learn}, guess {BKT.guess}, slip {BKT.slip}.{tried === null ? '' : ` Your own average over ${real.length} skills is ${pct(tried)}.`}</T>
  </Card>
}

/** Checked for colour-blind readers on the dark card, in this order. Each runs to a lighter shade of itself. */
/** Jewel tones that stay apart for colour-blind readers in this order. Each runs into a brighter neighbour of itself. */
const FILLS = [['#4f7df3', '#62c6ff'], ['#e8590c', '#ffa63d'], ['#0ca678', '#5ce6b8'], ['#b84dd6', '#f08cff'], ['#c58f00', '#ffd43b'], ['#1098ad', '#4fe0ee'], ['#e64980', '#ff8fa3'], ['#6c63e8', '#b3a1ff']] as const
function Gradient({ id, fill }: { id: string; fill: readonly [string, string] }) {
  return <Svg width="100%" height="100%" aria-hidden><Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={fill[0]} /><Stop offset="1" stopColor={fill[1]} /></LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#${id})`} /></Svg>
}

/** Thompson sampling on the person's real scene record. */
function Sampling() {
  const app = useApp(), { content } = useLayout()
  const [draws, setDraws] = useState<Draw<Scene>[]>(() => drawScenes(app.sceneInfo(), app.data.scenes[app.lang] ?? {}))
  const best = draws.reduce((a, b) => (b.score > a.score ? b : a)), sum = draws.reduce((n, d) => n + Math.max(0, d.score), 0) || 1
  // Each scene keeps its colour and its place, however the draw comes out.
  const parts = SCENE_IDS.map((id, i) => { const d = draws.find(x => x.scene === id)!; return { id, score: d.score, share: Math.max(0, d.score) / sum, fill: FILLS[i % FILLS.length]! } })
  return <Card>
    <T kind="heading">What should you practice next?</T>
    <T kind="small">Thompson sampling. Each scene draws a guess of how well you do there, from your own answers. Weak, due and goal scenes score higher. Draw again to see it explore.</T>
    <View accessible accessibilityLabel={parts.map(x => `${SCENES[x.id]} ${Math.round(x.share * 100)} percent`).join(', ')} style={{ flexDirection: 'row', gap: 2, height: 34, borderRadius: 10, overflow: 'hidden' }}>
      {parts.filter(x => x.share > 0).map(x => <View key={x.id} style={{ flexGrow: x.share, flexBasis: 0 }}><Gradient id={'bar-' + x.id} fill={x.fill} /></View>)}
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -6 }}>{parts.map(x => <View key={x.id} style={{ width: content >= 760 ? '33.33%' : content < 360 ? '100%' : '50%', padding: 6, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <View style={{ width: 16, height: 36, borderRadius: 6, overflow: 'hidden' }}><Gradient id={'key-' + x.id} fill={x.fill} /></View>
      <View style={{ flex: 1, minWidth: 0 }}><T kind={x.id === best.scene ? 'strong' : 'body'} lines={2}>{SCENES[x.id]}</T><T kind="small">{Math.round(x.share * 100)}% · score {x.score.toFixed(2)}</T></View>
    </View>)}</View>
    <T>This draw picks <T kind="strong">{SCENES[best.scene]}</T>.</T>
    <Row><Button kind="primary" icon="shuffle" label="Draw again" onPress={() => setDraws(drawScenes(app.sceneInfo(), app.data.scenes[app.lang] ?? {}))} /></Row>
  </Card>
}

function Speech() {
  const app = useApp()
  const phrase = PHRASES.map(p => app.said(p)).find(s => s && s.roman !== s.native) ?? app.said(PHRASES[0]!)
  const want = phrase?.roman ?? 'Kumusta po kayo', [said, setSaid] = useState(want.slice(0, -2)), score = similarity(want, said)
  return <Card>
    <T kind="heading">Did you say it right?</T>
    <T kind="small">Edit distance. It counts the letters to add, drop or swap to get from what was heard to the phrase.</T>
    <T kind="strong">{want}</T>
    <Field label="What was heard" value={said} onChangeText={setSaid} />
    <Line1 label="Match" value={score} figure={pct(score)} />
  </Card>
}

const TABS = [['you', 'Learns from you', 'cpu'], ['hear', 'Languages', 'globe'], ['recall', 'Memory', 'zap'], ['signs', 'Signs', 'thumbs-up'], ['speech', 'Speech', 'mic']] as const
type Tab = (typeof TABS)[number][0]
const STAGES = [['mic', 'Saaras', 'writes down the speech and names a language', '#7B5CFF'], ['cpu', 'Naive Bayes', 'checks the words on this device', '#2F6BFF'], ['headphones', 'A second listener', 'steps in when they disagree or the language is not Indian', '#0FA3A3'], ['help-circle', 'Prism and text check', 'vote in close calls', '#E0528F'], ['check', 'Weighted vote', 'adds it up, with your own corrections, and shows how sure it is', '#C5E72E']] as const

export default function Algorithms() {
  const app = useApp(), router = useRouter(), c = useTheme()
  const m = useMemo(() => evaluate(app.data.attempts), [app.data.attempts])
  const weakest = Object.entries(metrics.language.recall).sort((a, b) => a[1] - b[1]).slice(0, 5)
  const [tab, choose] = useState<Tab>('you')
  const board = [['Language from text', one(metrics.language.accuracy), `${metrics.language.pieces.toLocaleString('en')} unseen pieces of 8 words`], ['Hand signs', one(metrics.signs.models['small neural network'].accuracy), `${metrics.signs.hands.toLocaleString('en')} hands, 5-part test`],
    ['Your recall model', pct(m.accuracy), m.n ? `${m.n} of your answers` : 'after your first answers'], ['Brier score', m.brier === null ? '–' : m.brier.toFixed(2), '0 is perfect']] as const
  const figure = (n: number) => { const [name, value, about] = board[n]!; return <Card key={name} style={{ flexGrow: 1, flexBasis: 220, justifyContent: 'space-between' }}><T kind="label">{name}</T><T kind="title" color={c.accent}>{value}</T><T kind="small">{about}</T></Card> }
  return <Screen width={1080} title="Algorithms" lead="What runs behind Eaves, and how well it does">
    <Tabs label="Kinds of algorithm" options={TABS} value={tab} onChange={choose} />
    {tab === 'you' && <><Learned /><Sampling /></>}
    {tab === 'hear' && <><Detector /><Grid each={360}>
      <Card>
        <T kind="heading">How a recording is understood</T>
        <View style={{ marginTop: 6 }}>{STAGES.map(([icon, name, what, tone], i) => <View key={name} style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ alignItems: 'center' }}><View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}><Glyph name={icon} size={20} color={i === 4 ? '#12160A' : '#fff'} /></View>{i < 4 && <View style={{ width: 2, flexGrow: 1, minHeight: 18, backgroundColor: tone, opacity: .45 }} />}</View>
          <View style={{ flex: 1, paddingBottom: 18, justifyContent: 'center' }}><T kind="strong">{name}</T><T kind="small">{what}</T></View></View>)}</View>
      </Card>
      <Card>
        <T kind="heading">Where language detection slips</T>
        <T kind="small">Share found, for the five hardest of {metrics.language.languages} languages.</T>
        {weakest.map(([code, r]) => <Line1 key={code} label={nameOf(code) ?? code} value={r} figure={pct(r)} />)}
        <T kind="label">Most common mix-ups</T>
        {metrics.language.mixed.slice(0, 4).map(([pair, n]) => { const [a, b] = String(pair).split(' as '); return <T key={String(pair)} kind="small" color={c.ink}>{nameOf(a!) ?? a} read as {nameOf(b!) ?? b}, {n} times</T> })}
      </Card>
      <Card>
        <T kind="heading">Where am I likely to hear what?</T>
        <T kind="small">Bayes. Your place gives the starting belief, and each recording updates it.</T>
        {app.belief.slice(0, 6).map(b => <Line1 key={b.lang} label={nameOf(b.lang) ?? b.lang} value={b.p} figure={pct(b.p)} />)}
      </Card>
    </Grid><Row style={{ alignItems: 'stretch' }}>{figure(0)}</Row></>}
    {tab === 'recall' && <><Tracing /><Row style={{ alignItems: 'stretch', gap: 12 }}>{figure(2)}{figure(3)}</Row></>}
    {tab === 'signs' && <>
      <Card>
        <T kind="heading">Three models for hand signs</T>
        <T kind="small">Each was tested on the same hands. The best one ships in Signs. One person's hand can be in both training and test, so a new hand may score lower.</T>
        {Object.entries(metrics.signs.models).sort((a, b) => b[1].accuracy - a[1].accuracy).map(([name, r]) => <Line1 key={name} wide={150} label={name[0]!.toUpperCase() + name.slice(1)} value={r.accuracy} figure={one(r.accuracy)} />)}
        <Row><Button icon="thumbs-up" label="Try Signs" onPress={() => router.push('/app/signs')} /><Button icon="activity" label="Your analytics" onPress={() => router.push('/app/progress')} /></Row>
      </Card>
    <Row style={{ alignItems: 'stretch' }}>{figure(1)}</Row></>}
    {tab === 'speech' && <Speech />}
  </Screen>
}
