import { useLocalSearchParams, useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { PHRASES, SCENE_IDS, SCENES, type Phrase, type Scene } from '../../src/content/phrases'
import { similarity } from '../../src/core/learn'
import { isIndian, LANGUAGES } from '../../src/core/places'
import { canTranslate, canVoice, sarvamCode } from '../../src/core/support'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Chips, Columns, Field, Note, Row, Screen, T } from '../../src/design/ui'
import { useRecording } from '../../src/features/useRecording'
import { errorText, useSay } from '../../src/features/useSay'
import { romanise, transcribe, translate } from '../../src/providers/sarvam'
import { Swipe } from '../../src/motion/Swipe'
import { MASTERED, useApp } from '../../src/state'

type Kind = 'recall' | 'choose' | 'match'
const shuffle = <X,>(x: X[]) => x.map(v => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(p => p[1])

export default function Learn() {
  const app = useApp()
  const router = useRouter()
  const params = useLocalSearchParams<{ scene?: string }>()
  const [first] = useState(() => app.recommend())
  const scene: Scene = SCENE_IDS.includes(params.scene as Scene) ? (params.scene as Scene) : first.scene
  const [kind, setKind] = useState<Kind>('recall')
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
        // Sarvam writes Latin letters for the ten main languages only.
        const roman = isIndian(app.lang) ? await romanise(native, app.lang) : native
        app.update(d => ({ book: { ...d.book, [`${app.lang}:${p.id}`]: { native, roman } } }))
      }
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }

  const done = inScene.filter(p => app.mastery(p.id, 'produce') >= MASTERED).length
  return (
    <Screen width={1080} eyebrow="Practise" title="Learn" lead={`${LANGUAGES[app.lang]} · ${SCENES[scene]}`}>
      <Columns side={<>
      {missing.length > 0 ? <Card>
        <T>There is no built-in {LANGUAGES[app.lang]} pack yet.</T>
        {canTranslate(app.lang) ? <>
          <Button kind="primary" icon="download" label={busy ? 'Getting phrases…' : 'Translate these with Sarvam'} disabled={!app.hasKey || busy} onPress={load} />
          {!app.hasKey && <Note text="Needs your own Sarvam key, added in Profile." />}
        </> : <Note text={`No lessons for ${LANGUAGES[app.lang]} yet, and Sarvam does not translate it. Pick another language in Explore.`} />}
        <Note text={error} bad />
      </Card> : <>
        <Row>
          <Button label="Say it" selected={kind === 'recall'} onPress={() => setKind('recall')} />
          <Button label="Understand it" selected={kind === 'choose'} onPress={() => setKind('choose')} />
          <Button label="Match" selected={kind === 'match'} onPress={() => setKind('match')} />
        </Row>
        {kind === 'recall' && <Recall key={app.lang + scene} scene={scene} />}
        {kind === 'choose' && <Choose key={app.lang + scene} scene={scene} />}
        {kind === 'match' && <Match key={app.lang + scene} scene={scene} />}
      </>}
      </>}>
      <Chips>
        {SCENE_IDS.map(s => <Button key={s} label={SCENES[s]} selected={s === scene} onPress={() => pick(s, '')} />)}
      </Chips>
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
  const move = () => { cancelRec.current(); turn.current++; setId(next(phrase.id)); setRevealed(false); setHinted(false); setTyped('') }
  const answer = (correct: boolean, how: string) => {
    app.practise(phrase.id, 'produce', correct, scene, revealed || hinted)
    setNote(`${how} ${correct ? (revealed || hinted ? 'Noted. It does not count as remembered because you peeked.' : 'Well done.') : 'It will come back.'} Answer: ${line.roman}`)
    move()
  }
  const cancelRec = useRef<() => void>(() => {})
  /** The question that was on screen when recording began. */
  const asked = useRef(0)
  const rec = useRecording(async clip => {
    setNote('Listening…')
    try {
      const { transcript } = await transcribe(clip, 'transcribe', sarvamCode(app.lang))
      if (asked.current !== turn.current) return
      answer(similarity(transcript, line.native) >= 0.7, `Sarvam heard “${transcript}”.`)
    } catch (e) { setNote(errorText(e)) }
  }, setNote)
  cancelRec.current = rec.cancel

  const skip = () => { setNote(''); move() }
  return (
    <Swipe left={{ label: 'Skip', icon: 'skip-forward', run: skip }} right={{ label: 'Skip', icon: 'skip-forward', run: skip }}>
    <Card>
      <T kind="small">Say or type this in {LANGUAGES[app.lang]}. Swipe the card to skip.</T>
      <T kind="title" center style={{ marginTop: 24 }}>{phrase.en}</T>
      <T kind="small" center style={{ marginBottom: 20 }}>{phrase.fil}</T>
      {hinted && !revealed && <T color={c.muted}>Starts with “{line.roman.split(' ')[0]}…”</T>}
      {revealed ? <View><T kind="script">{line.native}</T><T color={c.muted}>{line.roman}</T></View> : null}
      <Field label="Type it in Latin letters or the local script" value={typed} onChangeText={setTyped} autoCapitalize="none" />
      <Row>
        <Button kind="primary" label="Check" disabled={!typed.trim()} onPress={() => answer(Math.max(similarity(typed, line.roman), similarity(typed, line.native)) >= 0.75, '')} />
        {app.hasKey && canVoice(app.lang) && <Button icon={rec.recording ? 'square' : 'mic'} label={rec.recording ? 'Stop' : 'Say it'} onPress={rec.recording ? rec.stop : () => { asked.current = turn.current; void rec.start() }} />}
      </Row>
      <Row>
        <Button kind="plain" label="Hint" disabled={hinted || revealed} onPress={() => setHinted(true)} />
        <Button kind="plain" label="Reveal" disabled={revealed} onPress={() => setRevealed(true)} />
        <Button kind="plain" icon="volume-2" label="Hear" onPress={() => { setHinted(true); void say(line.native, app.lang) }} />
        <Button kind="plain" label="Skip" onPress={skip} />
      </Row>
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
        onPress={() => { if (picked) return; setPicked(o.id); app.practise(q.right.id, 'recognise', o.id === q.right.id, scene) }} />)}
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
      app.practise(id, 'recognise', !missed.includes(id), scene)
      setSolved([...solved, id]); setNote('Matched.')
    } else { setMissed([...missed, chosen]); setNote('Not that one.') }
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
