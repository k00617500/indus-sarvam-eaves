import { curriculum, meaningFor } from '../core/curriculum'
import { Tabs as LevelTabs } from '../design/ui'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, TextInput, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { useRouter } from 'expo-router'
import { climbed, HEARTS, isRight, LEVELS, makeLevel, pointsFor, questionsIn, secondsFor, START, tierOf, TIERS, topLevel, totalXp, type Climb, type Question } from '../core/ladder'
import { earn, weekOf, weekPoints } from '../core/daily'
import { dayKey } from '../core/data'
import { LANGUAGES, type Lang } from '../core/places'
import { Glyph, type Icon } from '../design/Glyph'
import { sans, useTheme } from '../design/theme'
import { Bar, Button, Card, IconButton, Note, Row, T } from '../design/ui'
import { useReducedMotion } from '../motion/useReducedMotion'
import { play } from '../platform/sound'
import { useApp } from '../state'
import { Creature } from './Creature'
import { Stage } from './Stage'
import { say } from './useSay'

const Hearts = ({ left }: { left: number }) => { const c = useTheme(); return <View accessibilityLabel={`${left} of ${HEARTS} hearts left`} style={{ flexDirection: 'row', gap: 4 }}>{Array.from({ length: HEARTS }, (_, i) => <Glyph key={i} name="heart" size={19} color={i < left ? '#FF6B8A' : c.line} />)}</View> }
const Stars = ({ n, size = 13 }: { n: number; size?: number }) => { const c = useTheme(); return <View accessibilityLabel={`${n} of 3 stars`} style={{ flexDirection: 'row', gap: 2 }}>{[0, 1, 2].map(i => <Glyph key={i} name="star" size={size} color={i < n ? c.action : c.line} />)}</View> }

export interface Run { score: number; right: number; total: number; hearts: number; best: number }
/** One level: a question at a time, against the clock, with three hearts. */
export function Play({ lang, level, quiz: fixed, title, onEnd, onQuit }: { lang: Lang; level: number; /** Set questions, in place of random ones for the level. */ quiz?: Question[]; title?: string; onEnd: (r: Run) => void; onQuit: () => void }) {
  const c = useTheme()
  const app = useApp()
  const [quiz] = useState<Question[]>(() => fixed ?? makeLevel(lang, level, Math.random, app.data.book, curriculum(app.data, lang, level).focus, meaningFor(app.data,lang)))
  const [at, setAt] = useState(0)
  const [hearts, setHearts] = useState(HEARTS)
  const [run, setRun] = useState({ score: 0, right: 0, row: 0, best: 0 })
  const [given, setGiven] = useState('')
  const [tiles, setTiles] = useState<number[]>([])
  const [done, setDone] = useState<{ ok: boolean; got: number; late?: boolean }>()
  const q = quiz[at]!, limit = secondsFor(level, q.kind)
  const [left, setLeft] = useState(limit)
  const began = useRef(Date.now())
  useEffect(() => { began.current = Date.now(); setLeft(limit); if (q.kind === 'listen') void say(q.native, lang) }, [at])
  const settle = (answer: string, late = false) => {
    if (done) return
    const ok = !late && isRight(q, answer), share = 1 - (Date.now() - began.current) / 1000 / limit
    const row = ok ? run.row + 1 : 0, got = ok ? pointsFor(level, share, row) : 0
    play(ok ? 'right' : 'wrong'); setGiven(answer); setDone({ ok, got, late })
    setRun({ score: run.score + got, right: run.right + +ok, row, best: Math.max(run.best, row) }); if (!ok) setHearts(hearts - 1)
    app.practice(q.phrase.id, q.kind === 'meaning' || q.kind === 'listen' ? 'recognise' : 'produce', ok, q.phrase.scene)
  }
  const late = useRef(settle); late.current = settle
  useEffect(() => {
    if (done) return
    const t = setInterval(() => { const s = limit - (Date.now() - began.current) / 1000; setLeft(Math.max(0, s)); if (s <= 0) late.current('', true) }, 200)
    return () => clearInterval(t)
  }, [at, done])
  const next = () => {
    if (at + 1 === quiz.length || hearts <= 0) { play('done'); return onEnd({ ...run, total: quiz.length, hearts }) }
    setAt(at + 1); setGiven(''); setTiles([]); setDone(undefined)
  }
  const ask = { meaning: 'What does it mean?', listen: 'What did you hear?', reverse: 'How do you say it?', build: 'Put the words in order', type: 'Type it from memory' }[q.kind]
  const chip = (text: string, key: number, on: () => void, off = false) => <Pressable key={key} accessibilityRole="button" accessibilityLabel={text} disabled={!!done || off} onPress={on} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: c.rim, backgroundColor: off ? 'transparent' : c.pane, opacity: off ? .25 : 1 }}><T style={{ fontSize: 20 }}>{text}</T></Pressable>
  return <Card style={{ padding: 20, gap: 16 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><IconButton icon="x" label="Leave this level" onPress={onQuit} /><Bar value={(at + +!!done) / quiz.length} label="Questions answered" /><Hearts left={hearts} /></View>
    <Row style={{ justifyContent: 'space-between' }}><T kind="small">{title ?? `Level ${level}`} · {run.score} points{run.row > 1 ? ` · ${run.row} in a row` : ''}</T><T kind="label" color={left < 5 ? c.danger : c.ink} style={{ fontVariant: ['tabular-nums'] }}>{Math.ceil(left)} s</T></Row>
    <View style={{ minHeight: 120, justifyContent: 'center', gap: 6 }}>
      <T kind="small">{ask}</T>
      {q.kind === 'listen' ? <Button icon="volume-2" label="Play it again" onPress={() => void say(q.native, lang)} style={{ alignSelf: 'flex-start' }} /> : <T kind="title" style={{ fontSize: 34, lineHeight: 46 }}>{q.kind === 'meaning' ? q.native : q.phrase.en}</T>}
      {q.kind === 'meaning' && q.roman !== q.native && level <= 5 && <T kind="small">{q.roman}</T>}
    </View>
    {q.kind === 'build' ? <>
      <View style={{ minHeight: 64, flexDirection: 'row', flexWrap: 'wrap', gap: 8, borderBottomWidth: 1, borderColor: c.rim, paddingBottom: 10 }}>{tiles.map((t, i) => chip(q.options[t]!, t, () => setTiles(tiles.filter((_, k) => k !== i))))}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{q.options.map((o, i) => chip(o, i, () => setTiles([...tiles, i]), tiles.includes(i)))}</View>
      {!done && <Button kind="primary" label="Check" disabled={!tiles.length} onPress={() => settle(tiles.map(t => q.options[t]).join(' '))} />}
    </> : q.kind === 'type' ? <>
      <TextInput accessibilityLabel="Your answer" value={given} onChangeText={setGiven} editable={!done} autoFocus autoCorrect={false} autoCapitalize="none" onSubmitEditing={() => { if (given.trim()) settle(given) }} placeholder={`In ${LANGUAGES[lang]}, or in Latin letters`} placeholderTextColor={c.muted}
        style={{ minHeight: 60, borderRadius: 14, borderWidth: 1, borderColor: c.rim, paddingHorizontal: 16, fontSize: 22, fontFamily: sans, color: c.ink }} />
      {!done && <Button kind="primary" label="Check" disabled={!given.trim()} onPress={() => settle(given)} />}
    </> : <View style={{ gap: 8 }}>{q.options.map(o => { const right = !!done && o === q.answer, wrong = !!done && o === given && !done.ok
      return <Pressable key={o} accessibilityRole="button" accessibilityLabel={o} disabled={!!done} onPress={() => settle(o)} style={{ minHeight: 58, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, borderWidth: right || wrong ? 2 : 1, borderColor: right ? '#57CC99' : wrong ? c.danger : c.rim, backgroundColor: right ? '#57CC9930' : wrong ? '#FF8A7322' : c.pane }}><T style={{ fontSize: 18 }}>{o}</T></Pressable> })}</View>}
    {done && <View style={{ gap: 10 }}>
      <View accessibilityLiveRegion="polite"><T kind="heading" color={done.ok ? '#80ED99' : c.danger}>{done.ok ? `Right, +${done.got}` : done.late ? 'Out of time' : 'Not quite'}</T>
        {!done.ok && <T>{q.phrase.en} · {q.native}{q.roman !== q.native ? ` (${q.roman})` : ''}</T>}</View>
      <Button kind="primary" label={hearts <= 0 ? 'See how you did' : at + 1 === quiz.length ? 'Finish' : 'Next'} onPress={next} />
    </View>}
  </Card>
}

/** The step a person is on breathes, so the eye finds it first. */
function Beat({ children, on }: { children: React.ReactNode; on: boolean }) {
  const reduced = useReducedMotion(), v = useRef(new Animated.Value(0)).current
  useEffect(() => { if (!on || reduced) return; const run = Animated.loop(Animated.sequence([1, 0].map(toValue => Animated.timing(v, { toValue, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: false })))); run.start(); return () => run.stop() }, [on, reduced])
  return <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }] }}>{children}</Animated.View>
}

const HEX = 'M36 3Q40 .8 44 3L74 20Q78 22.3 78 27V63Q78 67.7 74 70L44 87Q40 89.2 36 87L6 70Q2 67.7 2 63V27Q2 22.3 6 20Z'
const HUES = [['#7B5CFF', '#C9B6FF'], ['#2F6BFF', '#A9CCFF'], ['#0FA3A3', '#A5F0DC'], ['#E0528F', '#FFC2D9'], ['#E0662F', '#FFD0A8']] as const
const ART: Record<Question['kind'], Icon> = { meaning: 'message-circle', reverse: 'repeat', listen: 'headphones', build: 'layers', type: 'edit-3' }
const W = 92, H = 104, DOWN = 92
/** The way up, in two columns of tiles joined by light, with the name of each step beside it. */
function Trail({ from, climb, enough, onPick }: { from: number; climb: Climb; enough: boolean; onPick: (n: number) => void }) {
  const c = useTheme()
  const tier = tierOf(from), [deep, soft] = HUES[tier]!, kinds = TIERS[tier]!.kinds, NAME = { meaning: 'Read it', reverse: 'Say it', listen: 'Hear it', build: 'Build it', type: 'Write it' }
  const width = 330, x = (i: number) => (i % 2 ? width / 2 + 12 : width / 2 - W - 12), y = (i: number) => i * DOWN
  return <View style={{ alignSelf: 'center', width, height: y(9) + H + 26, marginTop: 6 }}>
    <Svg width={width} height={y(9) + H} style={{ position: 'absolute' }}>
      <Defs><LinearGradient id={`beam${tier}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={deep} stopOpacity=".55" /><Stop offset="1" stopColor={deep} stopOpacity=".08" /></LinearGradient></Defs>
      {Array.from({ length: 9 }, (_, i) => { const on = climb.stars[from + i], ax = x(i) + W / 2, bx = x(i + 1) + W / 2, half = W / 2 - 6
        return <Path key={i} d={`M${ax - half} ${y(i) + H * .6}L${ax + half} ${y(i) + H * .6}L${bx + half} ${y(i + 1) + H * .4}L${bx - half} ${y(i + 1) + H * .4}Z`} fill={on ? `url(#beam${tier})` : '#FFFFFF08'} /> })}
    </Svg>
    {Array.from({ length: 10 }, (_, i) => {
      const n = from + i, stars = climb.stars[n] ?? 0, now = n === climb.level && !stars, open = n <= climb.level && enough, kind = kinds[i % kinds.length]!, id = `hex${n}`
      return <View key={n} style={{ position: 'absolute', left: x(i), top: y(i), width: W }}>
        <Beat on={now && enough}><Pressable accessibilityRole="button" accessibilityLabel={`Level ${n}, ${NAME[kind]}${stars ? `, ${stars} stars` : open ? '' : ', locked'}`} disabled={!open} onPress={() => onPick(n)}
          style={({ pressed }) => ({ width: W, height: H, alignItems: 'center', justifyContent: 'center', transform: [{ translateY: pressed ? 4 : 0 }] })}>
          <Svg width={W} height={H} viewBox="0 0 80 90" style={{ position: 'absolute' }}>
            <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={now ? '#F4FFB8' : stars ? soft : '#343746'} /><Stop offset="1" stopColor={now ? '#C5E72E' : stars ? deep : '#1A1C26'} /></LinearGradient></Defs>
            <Path d={HEX} fill={`url(#${id})`} stroke={now ? '#F4FFB8' : stars ? soft : '#FFFFFF22'} strokeWidth={1.2} />
          </Svg>
          {open ? <><Glyph name={ART[kind]} size={26} color={now ? '#12160A' : '#fff'} /><T kind="label" color={now ? '#12160A' : '#fff'}>{n}</T></> : <Glyph name="lock" size={22} color="#8A8DA0" />}
        </Pressable></Beat>
        <View style={{ position: 'absolute', top: 34, [i % 2 ? 'left' : 'right']: W + 8, width: 58, alignItems: i % 2 ? 'flex-start' : 'flex-end' }}>
          <T kind="small" color={open ? c.ink : c.muted} lines={1}>{NAME[kind]}</T>{stars > 0 && <Stars n={stars} />}</View>
      </View> })}
  </View>
}

export function Ladder({ onShare, sharing, note, start }: { onShare: () => void; sharing: boolean; note?: string; start?: boolean }) {
  const app = useApp()
  const c = useTheme()
  const climb = app.data.ladder[app.lang] ?? START
  const router = useRouter()
  const [level, setLevel] = useState(start && makeLevel(app.lang, climb.level, Math.random, app.data.book).length ? climb.level : 0)
  /** A message from before this run, which is not about it. */
  const [stale, setStale] = useState(note)
  const [end, setEnd] = useState<Run & { level: number; gained: number; open: boolean }>()
  const [tier, setTier] = useState(tierOf(climb.level))
  const [how, setHow] = useState(false)
  const [call, setCall] = useState(0)
  const enough = questionsIn(1) > 0 && makeLevel(app.lang, 1, Math.random, app.data.book).length > 0
  const finish = (r: Run) => {
    const next = climbed(climb, level, r.score, r.hearts)
    app.update(d => ({ ladder: { ...d.ladder, [app.lang]: { level: next.level, xp: next.xp, stars: next.stars } }, days: next.gained ? earn(d.days, dayKey(Date.now()), next.gained) : d.days }))
    setStale(note); setEnd({ ...r, level, gained: next.gained, open: next.level > climb.level }); setLevel(0); setTier(tierOf(next.level)); setCall(n => n + 1)
  }
  if (level && enough) return <Stage onClose={() => setLevel(0)}><Play key={`${level}-${app.lang}`} lang={app.lang} level={level} onEnd={finish} onQuit={() => setLevel(0)} /></Stage>
  if (end) return <Stage onClose={() => setEnd(undefined)}><Card style={{ alignItems: 'center', gap: 14, paddingVertical: 28 }}>
    {app.data.profile.animal && <Creature id={app.data.profile.animal} size={180} call={call} />}
    <T kind="title" center>{end.hearts > 0 ? `Level ${end.level} complete` : 'Out of hearts'}</T>
    <Stars n={Math.max(0, end.hearts)} size={30} />
    <T center>{end.right} of {end.total} right · best run {end.best} · {end.gained ? `+${end.gained} points` : end.hearts > 0 ? 'no new points, because you already did this well' : 'points count when you finish a level'}</T>
    <Row style={{ justifyContent: 'center' }}>
      <Button kind="primary" icon="play" label={end.hearts > 0 ? `Play level ${climb.level}` : 'Try again'} onPress={() => { setLevel(end.hearts > 0 ? climb.level : end.level); setEnd(undefined) }} />
      {end.gained > 0 && <Button icon="award" label={sharing ? 'Sending…' : 'Put it on the leaderboard'} disabled={sharing} onPress={onShare} />}
      <Button label="All levels" onPress={() => setEnd(undefined)} />
    </Row>
    <Note text={note === stale ? '' : note ?? ''} />
  </Card></Stage>
  const from = tier * 10 + 1
  return <>
    <Card style={{ gap: 14 }}>
      <Row style={{ justifyContent: 'space-between' }}><View><T kind="small">{LANGUAGES[app.lang]}</T><T kind="heading">Level {climb.level} of {LEVELS}</T></View><View style={{ alignItems: 'flex-end' }}><T kind="small">All languages</T><T kind="heading">{totalXp(app.data.ladder)} points</T></View></Row>
      <Bar value={Object.keys(climb.stars).length / LEVELS} label="Levels finished" />
      {enough ? <Button kind="primary" icon="play" label={climb.level === 1 && !climb.xp ? 'Start level 1' : `Play level ${climb.level}`} onPress={() => setLevel(climb.level)} /> : <Button kind="primary" icon="book-open" label={`Get your first ${LANGUAGES[app.lang]} lesson`} onPress={() => router.push('/app/learn')} />}
      <Button kind="plain" icon={how ? 'chevron-up' : 'help-circle'} label="How scoring works" onPress={() => setHow(!how)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
      {how && <View style={{ gap: 8 }}>{[
        ['A right answer', 'Easy gives 10, Intermediate 20, Average 30, Difficult 40 and Extreme 50.'], ['Speed', 'Up to 5 more. The sooner you answer, the more you get.'], ['In a row', '2 more for each right answer in a row, up to 10.'],
        ['Hearts and stars', 'You have three hearts. A wrong or late answer costs one. Hearts left at the end become stars.'], ['Playing again', 'You earn points again only when you beat your old stars, so nobody climbs by repeating level 1.'], ['Leaderboard', 'Your points from every language, sent only when you tap.'],
      ].map(([a, b]) => <View key={a} style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 8 }}><T kind="label">{a}</T><T kind="small">{b}</T></View>)}</View>}
    </Card>
    <Card style={{ gap: 16 }}>
      <LevelTabs label="Difficulty" options={TIERS.map((t,i) => [String(i), t.name, i > tierOf(climb.level) ? 'lock' : 'zap'] as const)} value={String(tier)} onChange={v => setTier(Number(v))} />
      <T kind="small">{TIERS[tier]!.about} Levels {from} to {from + 9}.</T>
      <Trail from={from} climb={climb} enough={enough} onPick={setLevel} />
    </Card>
  </>
}
export const useScore = () => { const app = useApp(); return { solid: app.mastered, answers: app.data.attempts.length, streak: app.streak, xp: totalXp(app.data.ladder), level: topLevel(app.data.ladder), week: weekOf(dayKey(Date.now())), points: weekPoints(app.data.days, dayKey(Date.now())) } }
