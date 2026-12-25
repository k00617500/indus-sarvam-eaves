import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import { PHRASES, SCENE_IDS, SCENES, type Phrase, type Scene } from '../../src/content/phrases'
import { similarity } from '../../src/core/learn'
import { isIndian, LANGUAGES } from '../../src/core/places'
import { canVoice, sarvamCode } from '../../src/core/support'
import { Glyph } from '../../src/design/Glyph'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Columns, Field, Note, Row, Screen, T, Chips, useLayout } from '../../src/design/ui'
import { useRecording } from '../../src/features/useRecording'
import { errorText, useSay } from '../../src/features/useSay'
import { romanise, transcribe, translate } from '../../src/providers/sarvam'
import { play } from '../../src/platform/sound'
import { Swipe } from '../../src/motion/Swipe'
import { useReducedMotion } from '../../src/motion/useReducedMotion'
import { MASTERED, useApp } from '../../src/state'

type Kind = 'cards' | 'recall' | 'choose' | 'match' | 'test'
const shuffle = <X,>(x: X[]) => x.map(v => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(p => p[1])

export default function Learn() {
  const app = useApp()
  const router = useRouter()
  const params = useLocalSearchParams<{ scene?: string }>()
  const [first] = useState(() => app.recommend())
  const scene: Scene = SCENE_IDS.includes(params.scene as Scene) ? (params.scene as Scene) : first.scene
  const [kind, setKind] = useState<Kind>('cards')
  const [why, setWhy] = useState(first.why)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inScene = PHRASES.filter(p => p.scene === scene)
  const missing = inScene.filter(p => !app.said(p))
  const pick = (s: Scene, reason: string) => { router.setParams({ scene: s }); setWhy(reason) }

  async function load() {
    setBusy(true); setError('')
    try {
      // One at a time, to stay inside Sarvam's per-minute limit.
      for (const p of missing) {
        const native = await translate(p.en, 'en-IN', app.lang)
        const roman = isIndian(app.lang) ? await romanise(native, app.lang).catch(() => native) : native
        app.update(d => ({ book: { ...d.book, [`${app.lang}:${p.id}`]: { native, roman } } }))
      }
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }

  const done = inScene.filter(p => app.mastery(p.id, 'produce') >= MASTERED).length
  return (
    <Screen width={1080} eyebrow="Practise" title="Learn" lead={`${LANGUAGES[app.lang]} · ${SCENES[scene]}`}>
      <Columns sideFirst side={<>
      {missing.length > 0 ? <Card>
        <T>There is no built-in {LANGUAGES[app.lang]} pack yet.</T>
          <Button kind="primary" icon="download" label={busy ? 'Getting phrases…' : 'Translate these with Sarvam'} disabled={busy} onPress={load} />
        <Note text={error} bad />
      </Card> : <>
        <Chips>
          <Button label="Flashcards" selected={kind === 'cards'} onPress={() => setKind('cards')} />
          <Button label="Say it" selected={kind === 'recall'} onPress={() => setKind('recall')} />
          <Button label="Understand it" selected={kind === 'choose'} onPress={() => setKind('choose')} />
          <Button label="Match" selected={kind === 'match'} onPress={() => setKind('match')} />
          <Button label="Test" selected={kind === 'test'} onPress={() => setKind('test')} />
        </Chips>
        {kind === 'cards' && <Cards key={app.lang + scene} scene={scene} />}
        {kind === 'test' && <Test key={app.lang + scene} scene={scene} />}
        {kind === 'recall' && <Recall key={app.lang + scene} scene={scene} />}
        {kind === 'choose' && <Choose key={app.lang + scene} scene={scene} />}
        {kind === 'match' && <Match key={app.lang + scene} scene={scene} />}
      </>}
      </>}>
      <Path scene={scene} onPick={s => pick(s, '')} />
      <Row>
        <Button icon="shuffle" label="Choose for me" onPress={() => { const n = app.recommend(); pick(n.scene, n.why) }} />
        <Button icon="book" label="Phrasebook" onPress={() => router.push('/app/phrasebook')} />
      </Row>
      <Note text={why} />
      <Row><Bar value={done / inScene.length} label="Phrases you can say in this scene" /><T kind="small">{done} of {inScene.length} you can say</T></Row>
      </Columns>
    </Screen>)
}

const weakestFirst = (list: Phrase[], score: (id: string) => number) => shuffle(list).sort((a, b) => score(a.id) - score(b.id))

/** Productive recall: produce the phrase before seeing it. A reveal means it does not count. */
function Recall({ scene }: { scene: Scene }) {
  const app = useApp()
  const c = useTheme()
  const { say, error: sayError } = useSay()
  const inScene = PHRASES.filter(p => p.scene === scene)
  const next = (skip?: string) => weakestFirst(inScene.filter(p => p.id !== skip), id => app.mastery(id, 'produce'))[0]!.id
  const [id, setId] = useState(() => next())
  const [revealed, setRevealed] = useState(false)
  const [hinted, setHinted] = useState(false)
  const [typed, setTyped] = useState('')
  const [note, setNote] = useState('')
  const phrase = inScene.find(p => p.id === id)!
  /** Changes with each question, so a late voice result cannot grade the wrong one. */
  const turn = useRef(0)
  const line = app.said(phrase)!
  const cancelRec = useRef<() => void>(() => {})
  const askedAt = useRef(0)
  const move = () => { cancelRec.current(); turn.current++; setId(next(phrase.id)); setRevealed(false); setHinted(false); setTyped('') }
  const answer = (correct: boolean, how: string) => {
    play(correct ? 'right' : 'wrong')
    app.practise(phrase.id, 'produce', correct, scene, revealed || hinted)
    setNote(`${how} ${correct ? (revealed || hinted ? 'Noted. It does not count as remembered because you peeked.' : 'Well done.') : 'It will come back.'} Answer: ${line.roman}`)
    move()
  }
  const rec = useRecording(async clip => {
    setNote('Listening…')
    try {
      const { transcript } = await transcribe(clip, 'transcribe', sarvamCode(app.lang))
      if (askedAt.current !== turn.current) return
      answer(similarity(transcript, line.native) >= 0.7, `Sarvam heard “${transcript}”.`)
    } catch (e) { setNote(errorText(e)) }
  }, setNote)
  cancelRec.current = rec.cancel

  const skip = () => { setNote(''); move() }
  return (
    <Swipe left={{ label: 'Skip', icon: 'skip-forward', run: skip }} right={{ label: 'Skip', icon: 'skip-forward', run: skip }}>
    <Card tone="blue">
      <T kind="small">Say or type this in {LANGUAGES[app.lang]}. Swipe the card to skip.</T>
      <T kind="title">{phrase.en}</T>
      {['Filipino','Tagalog'].includes(app.data.profile.native) && <T kind="small">{phrase.fil}</T>}
      {hinted && !revealed && <T color={c.muted}>Starts with “{line.roman.split(' ')[0]}…”</T>}
      {revealed ? <View><T kind="script">{line.native}</T><T color={c.muted}>{line.roman}</T></View> : null}
      <Field label="Type it in Latin letters or the local script" value={typed} onChangeText={setTyped} autoCapitalize="none" />
      <Row>
        <Button kind="primary" label="Check" disabled={!typed.trim()} onPress={() => answer(Math.max(similarity(typed, line.roman), similarity(typed, line.native)) >= 0.75, '')} />
        {canVoice(app.lang) && <Button icon={rec.recording ? 'square' : 'mic'} label={rec.recording ? 'Stop' : 'Say it'} onPress={rec.recording ? rec.stop : () => { askedAt.current = turn.current; void rec.start() }} />}
      </Row>
      <Row>
        <Button kind="plain" label="Hint" disabled={hinted || revealed} onPress={() => setHinted(true)} />
        <Button kind="plain" label="Reveal" disabled={revealed} onPress={() => setRevealed(true)} />
        <Button kind="plain" icon="volume-2" label="Hear" onPress={() => { setHinted(true); void say(line.native, app.lang) }} />
        <Button kind="plain" label="Skip" onPress={skip} />
      </Row>
      {canVoice(app.lang) && <T kind="small">Say it sends your recording to Sarvam when you stop.</T>}
      <Note text={note || sayError} />
    </Card>
    </Swipe>)
}

/** Recognition, tracked separately from recall. */
function Choose({ scene }: { scene: Scene }) {
  const app = useApp()
  const inScene = PHRASES.filter(p => p.scene === scene)
  const make = (skip?: string) => {
    const right = weakestFirst(inScene.filter(p => p.id !== skip), id => app.mastery(id, 'recognise'))[0]!
    return { right, options: shuffle([right, ...shuffle(inScene.filter(p => p.id !== right.id)).slice(0, 3)]) }
  }
  const [q, setQ] = useState(() => make())
  const [picked, setPicked] = useState('')
  const line = app.said(q.right)!
  const next = () => { setQ(make(q.right.id)); setPicked('') }
  return (
    <Swipe left={picked ? { label: 'Next', icon: 'arrow-right', run: next } : undefined}>
    <Card>
      <T kind="small">Someone says this to you. What does it mean?</T>
      <T kind="script">{line.native}</T>
      <T kind="small">{line.roman}</T>
      {q.options.map(o => <Button key={o.id} label={o.en} selected={!!picked && o.id === q.right.id} kind={picked === o.id && o.id !== q.right.id ? 'danger' : 'quiet'}
        onPress={() => { if (picked) return; setPicked(o.id); play(o.id === q.right.id ? 'right' : 'wrong'); app.practise(q.right.id, 'recognise', o.id === q.right.id, scene, false, o.id === q.right.id ? undefined : o.id) }} />)}
      {picked ? <><Note text={picked === q.right.id ? 'Correct.' : `Not quite. It means “${q.right.en}”.`} />
        <Button kind="primary" label="Next" onPress={next} /></> : null}
    </Card>
    </Swipe>)
}

function Match({ scene }: { scene: Scene }) {
  const app = useApp()
  const make = () => {
    const four = weakestFirst(PHRASES.filter(p => p.scene === scene), id => app.mastery(id, 'recognise')).slice(0, 4)
    return { left: shuffle(four), right: shuffle(four) }
  }
  const [board, setBoard] = useState(make)
  const [chosen, setChosen] = useState('')
  const [solved, setSolved] = useState<string[]>([])
  const [missed, setMissed] = useState<string[]>([])
  const [note, setNote] = useState('')
  function choose(id: string) {
    if (!chosen) return
    if (id === chosen) {
      // The last pair is forced, so it is not recorded at all.
      if (solved.length < board.left.length - 1) app.practise(id, 'recognise', !missed.includes(id), scene)
      play(solved.length === board.left.length - 1 ? 'done' : 'right')
      setSolved([...solved, id]); setNote('Matched.')
    } else { play('wrong'); setMissed([...missed, chosen]); setNote('Not that one.') }
    setChosen('')
  }
  return (
    <Card>
      <T kind="small">Pick a phrase, then its meaning.</T>
      <Row style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <View style={{ flex: 1, gap: 8 }}>{board.left.map(p => <Button key={p.id} label={app.said(p)!.native} selected={chosen === p.id} disabled={solved.includes(p.id)} onPress={() => setChosen(p.id)} style={{ paddingVertical: 8 }} />)}</View>
        <View style={{ flex: 1, gap: 8 }}>{board.right.map(p => <Button key={p.id} label={p.en} disabled={solved.includes(p.id) || !chosen} onPress={() => choose(p.id)} style={{ paddingVertical: 8 }} />)}</View>
      </Row>
      <Note text={note} />
      {solved.length === board.left.length && <Button kind="primary" label="More" onPress={() => { setBoard(make()); setSolved([]); setMissed([]); setNote('') }} />}
    </Card>)
}

/** Flashcards: tap to flip, swipe right if you know it, left if you are still learning. */
function Cards({ scene }: { scene: Scene }) {
  const app = useApp()
  const { say, error } = useSay()
  const [deck, setDeck] = useState(() => weakestFirst(PHRASES.filter(p => p.scene === scene), id => app.mastery(id, 'recognise')))
  const [at, setAt] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [seen, setSeen] = useState(false)
  const [known, setKnown] = useState(0)
  const card = deck[at]
  const restart = (list: Phrase[]) => { setDeck(shuffle(list)); setAt(0); setKnown(0); setFlipped(false); setSeen(false) }
  if (!card) return <Card tone="aqua">
    <T kind="heading">Deck finished</T>
    <T>You knew {known} of {deck.length}.</T>
    <Button kind="primary" icon="shuffle" label="Shuffle and go again" onPress={() => restart(deck)} />
  </Card>
  const line = app.said(card)!
  const grade = (knew: boolean) => {
    // A self-grade after seeing the meaning is practice, never recall.
    play(at + 1 === deck.length ? 'done' : knew ? 'right' : 'flip')
    app.practise(card.id, 'recognise', knew, scene, seen)
    setKnown(known + +knew); setAt(at + 1); setFlipped(false); setSeen(false)
  }
  return <>
    <Row><Bar value={at / deck.length} label="Cards done" /><T kind="small">{at + 1} of {deck.length}</T></Row>
    <Swipe key={card.id} left={{ label: 'Still learning', icon: 'rotate-ccw', run: () => grade(false) }} right={{ label: 'I know it', icon: 'check', run: () => grade(true) }}>
      <Turn flipped={flipped}>
        <Card tone={flipped ? 'rose' : 'violet'} style={{ minHeight: 340, justifyContent: 'space-between', alignItems: 'center', paddingVertical: 28 }}>
          <T kind="eyebrow">{flipped ? 'Meaning' : LANGUAGES[app.lang]}</T>
          <Pressable accessibilityRole="button" accessibilityLabel="Flip the card" onPress={() => { play('flip'); setFlipped(!flipped); setSeen(true) }} style={{ alignSelf: 'stretch', flexGrow: 1, justifyContent: 'center', gap: 8 }}>
            {flipped ? <T kind="title" center>{card.en}</T> : <><T kind="title" center style={{ lineHeight: 60 }}>{line.native}</T><T kind="small" center>{line.roman}</T></>}
          </Pressable>
          <Row style={{ justifyContent: 'center' }}>
            <Button icon="refresh-cw" label="Flip" onPress={() => { play('flip'); setFlipped(!flipped); setSeen(true) }} />
            <Button icon="volume-2" label="Hear" onPress={() => void say(line.native, app.lang)} />
          </Row>
          <Note text={error} />
        </Card>
      </Turn>
    </Swipe>
    <Row style={{ justifyContent: 'center' }}>
      <Button icon="rotate-ccw" label="Still learning" onPress={() => grade(false)} />
      <Button kind="primary" icon="check" label="I know it" onPress={() => grade(true)} />
    </Row>
  </>
}

/** A scored test over the whole scene, with no hints and feedback at the end. */
function Test({ scene }: { scene: Scene }) {
  const app = useApp()
  const inScene = PHRASES.filter(p => p.scene === scene)
  const make = () => shuffle(inScene).slice(0, 8).map(right => ({ right, options: shuffle([right, ...shuffle(inScene.filter(p => p.id !== right.id)).slice(0, 3)]) }))
  const [quiz, setQuiz] = useState(make)
  const [picks, setPicks] = useState<string[]>([])
  const q = quiz[picks.length]
  if (!q) {
    const right = quiz.filter((x, i) => picks[i] === x.right.id).length
    return <Card tone="blue">
      <T kind="title">{Math.round(right / quiz.length * 100)}%</T>
      <T>{right} of {quiz.length} correct</T>
      {quiz.map((x, i) => <T key={x.right.id} kind="small">{picks[i] === x.right.id ? '✓' : '✕'} {app.said(x.right)!.roman} · {x.right.en}</T>)}
      <Button kind="primary" label="New test" onPress={() => { setQuiz(make()); setPicks([]) }} />
    </Card>
  }
  const line = app.said(q.right)!
  return <Card>
    <T kind="small">Question {picks.length + 1} of {quiz.length}</T>
    <T kind="script">{line.native}</T>
    <T kind="small">{line.roman}</T>
    {q.options.map(o => <Button key={o.id} label={o.en} onPress={() => {
      app.practise(q.right.id, 'recognise', o.id === q.right.id, scene, false, o.id === q.right.id ? undefined : o.id)
      setPicks([...picks, o.id])
    }} />)}
  </Card>
}

/** A winding path of scenes. A node fills as its phrases become solid and gets a tick when all are. */
function Path({ scene, onPick }: { scene: Scene; onPick: (s: Scene) => void }) {
  const app = useApp()
  const c = useTheme()
  const xp = app.data.attempts.filter(a => a.lang === app.lang && a.correct && !a.assisted).length * 10
  const { two } = useLayout()
  const [all, setAll] = useState(false)
  return <View style={{ gap: 8 }}>
    <Row style={{ justifyContent: 'space-between' }}><T kind="label">{xp} XP</T><T kind="label">{app.streak} day streak</T></Row>
    {SCENE_IDS.filter(s => two || all || s === scene).map(s => {
      const list = PHRASES.filter(p => p.scene === s)
      const tried = (id: string, mode: 'produce' | 'recognise') => app.data.skills[`${app.lang}:${id}:${mode}`]?.p ?? 0
      const level = list.reduce((sum, p) => sum + Math.max(tried(p.id, 'produce'), tried(p.id, 'recognise')), 0) / list.length
      const done = list.every(p => Math.max(app.mastery(p.id, 'produce'), app.mastery(p.id, 'recognise')) >= MASTERED)
      const on = s === scene
      return <Pressable key={s} accessibilityRole="button" accessibilityLabel={SCENES[s]} accessibilityState={{ selected: on }} onPress={() => onPick(s)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, backgroundColor: on ? c.tint : c.card, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.soft }}>
          <Glyph name={done ? 'check' : on ? 'play' : 'star'} size={18} color={on || done ? c.accent : c.muted} />
        </View>
        <View style={{ flex: 1, gap: 6, minWidth: 0 }}><T>{SCENES[s]}</T><Bar value={level} label={`${SCENES[s]} progress`} /></View>
        <T kind="small" style={{ width: 44, textAlign: 'right' }}>{done ? 'Done' : level ? `${Math.round(level * 100)}%` : 'Start'}</T>
      </Pressable>
    })}
    {!two && <Button label={all ? 'Show this lesson only' : 'All lessons'} icon={all ? 'chevron-up' : 'chevron-down'} onPress={() => setAll(!all)} />}
  </View>
}

/** A quick turn each time the card is flipped. */
function Turn({ flipped, children }: { flipped: boolean; children: ReactNode }) {
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(1)).current
  useEffect(() => {
    t.setValue(reduced ? 1 : 0)
    const run = Animated.timing(t, { toValue: 1, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: false })
    run.start()
    return () => run.stop()
  }, [flipped, reduced])
  return <Animated.View style={{ transform: [{ perspective: 900 }, { rotateY: t.interpolate({ inputRange: [0, 1], outputRange: ['70deg', '0deg'] }) }] }}>{children}</Animated.View>
}
