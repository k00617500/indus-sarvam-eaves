import { useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { ALPHABET, fingerOff, readSign, spellable, SURE, typicalHand, type Points } from '../../src/core/signs'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Columns, Field, Row, Screen, T, useLayout } from '../../src/design/ui'
import { HandShape } from '../../src/features/HandShape'
import { SignCamera, signCamera } from '../../src/features/SignCamera'
import { play } from '../../src/platform/sound'
import { useApp } from '../../src/state'

/** What to watch for in each letter. */
const TIPS: Record<string, string> = {
  A: 'Fist, thumb resting at the side.', B: 'Four fingers straight and together, thumb folded across the palm.', C: 'Curve the hand like the letter C, seen from the side.',
  D: 'Index finger up. The others meet the thumb.', E: 'Fingertips bent down to the thumb.', F: 'Index finger and thumb touch. The other three point up.',
  G: 'Index finger and thumb point sideways, side by side.', H: 'Index and middle fingers point sideways together.', I: 'Only the little finger is up.',
  J: 'Little finger up, then draw a J in the air.', K: 'Index and middle fingers up in a V, thumb between them.', L: 'Index finger up, thumb out.',
  M: 'Thumb under three fingers.', N: 'Thumb under two fingers.', O: 'Fingertips meet the thumb in a round shape.', P: 'Like K, but pointing down.',
  Q: 'Like G, but pointing down.', R: 'Index and middle fingers crossed.', S: 'Fist, thumb across the front of the fingers.', T: 'Thumb between the index and middle fingers.',
  U: 'Index and middle fingers up, together.', V: 'Index and middle fingers up, apart.', W: 'Index, middle and ring fingers up.', X: 'Index finger bent like a hook.',
  Y: 'Thumb and little finger out.', Z: 'Index finger draws a Z in the air.',
}
/** Pictures in a row that must agree before a letter counts, about half a second. */
const HOLD = 10

export default function Signs() {
  const app = useApp()
  const c = useTheme()
  const { content } = useLayout()
  const [word, setWord] = useState('')
  const letters = spellable(word)
  const [at, setAt] = useState(0)
  const [single, setSingle] = useState('A')
  const [live, setLive] = useState(false)
  const [seen, setSeen] = useState<{ letter: string; share: number; tip: string } | null>(null)
  const [right, setRight] = useState(false)
  const streak = useRef(0)
  const spelling = letters.length > 0, done = spelling && at >= letters.length
  const letter = spelling ? letters[Math.min(at, letters.length - 1)]! : single
  const hand = typicalHand(letter), moves = !hand
  const fresh = () => { streak.current = 0; setRight(false); setSeen(null) }
  const go = (to: string) => { setSingle(to); setWord(''); setAt(0); fresh() }
  const next = () => { fresh(); if (spelling) setAt(i => i + 1); else setSingle(ALPHABET[(ALPHABET.indexOf(single) + 1) % 26]!) }

  function look(p: Points | null) {
    if (right || done || moves) return
    if (!p) { streak.current = 0; return setSeen(null) }
    const best = readSign(p)[0]!, hit = best.letter === letter && best.share >= SURE
    streak.current = hit ? streak.current + 1 : 0
    setSeen({ ...best, tip: hit ? 'Hold it…' : fingerOff(p, letter) ?? '' })
    if (streak.current < HOLD) return
    streak.current = 0
    setRight(true)
    if (app.data.sound) play('right')
    if (!app.data.signs.includes(letter)) app.update(d => ({ signs: [...d.signs, letter] }))
  }
  const learnt = app.data.signs.length
  return <Screen width={1080} title="Signs" lead="American Sign Language alphabet. It works with one hand.">
    <Field label="Spell a word or your name" value={word} maxLength={16} autoCorrect={false} onChangeText={w => { setWord(w); setAt(0); fresh() }} />
    {spelling && <Row>{[...letters].map((l, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Letter ${i + 1}, ${l}`} accessibilityState={{ selected: i === at }} onPress={() => { setAt(i); fresh() }}
      style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: i === at ? c.ink : i < at ? c.tint : c.card }}><T kind="strong" color={i === at ? '#000' : i < at ? c.accent : c.ink}>{l}</T></Pressable>)}</Row>}
    <Columns side={
      <Card style={{ flexGrow: 1, minHeight: 440 }}>
        <T kind="label">{done ? 'Spelled' : 'Your hand'}</T>
        {live && !done ? <SignCamera onHand={look} onClose={() => { setLive(false); fresh() }} />
          : <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
            <T center color={c.muted}>{done ? `You reached the end of ${letters}.` : signCamera ? 'Turn on the camera to check your hand. The picture stays on this device and is not kept.' : 'The camera check works in the browser version of Eaves.'}</T>
            {done ? <Button icon="rotate-ccw" label="Spell it again" onPress={() => { setAt(0); fresh() }} /> : signCamera && <Button kind="primary" icon="camera" label="Check with the camera" onPress={() => setLive(true)} />}
          </View>}
        {live && !done && <View accessibilityLiveRegion="polite" style={{ minHeight: 52 }}>
          {moves ? <T>{letter} is drawn in the air. The camera check reads still hands only, so practise this one yourself.</T>
            : right ? <T kind="strong" color={c.accent}>That reads as {letter}.</T>
              : seen ? <T>{seen.share >= SURE ? `Reads as ${seen.letter}, ${Math.round(seen.share * 100)}% sure.` : 'Not clear yet.'} {seen.tip && (seen.tip.endsWith('…') ? seen.tip : `Check your ${seen.tip}.`)}</T>
                : <T color={c.muted}>Show one hand to the camera.</T>}
        </View>}
      </Card>}>
      <Card style={{ flexGrow: 1, minHeight: 440 }}>
        <Row style={{ justifyContent: 'space-between' }}><T kind="title">{letter}</T><Button kind={right ? 'primary' : undefined} icon="arrow-right" label="Next" disabled={done} onPress={next} /></Row>
        <View style={{ flex: 1, minHeight: 240, alignItems: 'center', justifyContent: 'center' }}>
          {hand ? <HandShape points={hand} size={240} mirror={live} label={`Hand showing the letter ${letter}`} />
            : <HandShape points={typicalHand(letter === 'J' ? 'I' : 'D')!} size={240} mirror={live} label={`Starting hand for the letter ${letter}`} />}
        </View>
        <T>{TIPS[letter]}</T>
        <T kind="small">{live ? 'Shown like a mirror, for your right hand.' : 'A right hand, as the other person sees it.'}</T>
      </Card>
    </Columns>
    <Card>
      <Row style={{ justifyContent: 'space-between' }}><T kind="heading">Alphabet</T><T kind="small">{learnt} of 24 checked with the camera</T></Row>
      <Bar value={learnt / 24} label="Letters checked with the camera" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4 }}>{[...ALPHABET].map(l => { const p = typicalHand(l), on = !spelling && l === single, ok = app.data.signs.includes(l)
        return <View key={l} style={{ width: `${100 / (content >= 900 ? 13 : content >= 600 ? 9 : 5)}%`, padding: 4 }}><Pressable accessibilityRole="button" accessibilityLabel={`Letter ${l}${ok ? ', checked' : ''}`} accessibilityState={{ selected: on }} onPress={() => go(l)}
          style={{ height: 92, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 12, borderWidth: 1, borderColor: on ? c.accent : 'transparent', backgroundColor: c.soft }}>
          {p ? <HandShape points={p} size={50} label="" /> : <View style={{ height: 50, justifyContent: 'center' }}><T kind="small">moves</T></View>}
          <T kind="strong" color={ok ? c.accent : c.ink}>{l}</T>
        </Pressable></View> })}</View>
    </Card>
    <T kind="small">Hand shapes and the checker come from ASLNow!, landmarks of volunteers’ hands (MIT licence). In our test it read 97% of 1,874 hands correctly, but the same people may be in training and test, so expect less with your own hand. No Deaf signer has reviewed this page. Indian Sign Language spells with two hands and is not here yet.</T>
  </Screen>
}
