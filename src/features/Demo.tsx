import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, View } from 'react-native'
import { PACKS } from '../content/phrases'
import { LANGUAGES, type Lang } from '../core/places'
import { useTheme } from '../design/theme'
import { Button, Card, Chips, Row, T } from '../design/ui'
import { DotWave } from '../motion/DotWave'
import { Swipe } from '../motion/Swipe'
import { useReducedMotion } from '../motion/useReducedMotion'

const TABS = [
  { name: 'Listen', icon: 'mic', tone: 'rose', text: 'Record a short clip, with permission. Eaves names the likely language, shows the meaning and picks words worth keeping.' },
  { name: 'Scan', icon: 'camera', tone: 'violet', text: 'Photograph a sign or menu. The text is read by AI, or offline in your browser, and you can correct it before translating.' },
  { name: 'Translate', icon: 'repeat', tone: 'blue', text: 'Say it in English or Filipino. Show the answer full screen, or play it aloud.' },
  { name: 'Learn', icon: 'book-open', tone: 'aqua', text: 'Short practice that brings back what you miss and picks the next scene for you.' },
] as const
const SHOWN: Lang[] = ['hi-IN', 'ta-IN', 'es', 'ja', 'sw']
const STEPS = 6

/** Fades and lifts each time `show` changes. */
function Pop({ show, children }: { show: string; children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    t.setValue(0)
    const run = Animated.timing(t, { toValue: 1, duration: reduced ? 0 : 420, easing: Easing.out(Easing.cubic), useNativeDriver: false })
    run.start()
    return () => run.stop()
  }, [show, reduced])
  return <Animated.View style={{ gap: 6, alignSelf: 'stretch', opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>
}

/** A picture of how each tool works, using built-in phrases. It records nothing and sends nothing. */
export function Demo({ onTry }: { onTry: (name: string) => void }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  const [tab, setTab] = useState(0)
  const [step, setStep] = useState(0)
  const [paused, setPaused] = useState(false)
  /** Once a visitor picks a tool, it plays through and stays there. */
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (reduced || paused) return
    const timer = setInterval(() => setStep(v => (held && v >= STEPS - 1 ? v : v + 1)), 900)
    return () => clearInterval(timer)
  }, [reduced, paused, held])
  useEffect(() => { if (step >= STEPS) { setStep(0); setTab(v => (v + 1) % TABS.length) } }, [step])
  const pick = (i: number) => { setTab((i + TABS.length) % TABS.length); setStep(0); setHeld(true); setPaused(false) }
  const at = reduced ? STEPS - 1 : step
  const now = TABS[tab]!
  const way = PACKS['hi-IN']!.way0!
  const lang = SHOWN[at % SHOWN.length]!
  const hello = PACKS[lang]!.greet1!
  const words = way.native.split(' ')

  return <View style={{ gap: 14 }}>
    <Row style={{ justifyContent: 'space-between' }}><T kind="title">See it work</T><T kind="eyebrow">Demo</T></Row>
    <Chips>{TABS.map((x, i) => <Button key={x.name} icon={x.icon} label={x.name} selected={i === tab} onPress={() => pick(i)} />)}</Chips>
    <Swipe left={{ label: 'Next', icon: 'arrow-right', run: () => pick(tab + 1) }} right={{ label: 'Back', icon: 'arrow-left', run: () => pick(tab - 1) }}>
      <Card tone={now.tone} style={{ minHeight: 340, justifyContent: 'space-between', alignItems: 'center', paddingVertical: 28 }}>
        {tab === 0 && <>
          <DotWave level={at < 3 ? undefined : 0.12} color={c.ink} />
          <T kind="script" center>{words.slice(0, at + 1).join(' ')}</T>
          <Pop show={at >= 3 ? 'meaning' : 'wait'}><T center>{at >= 3 ? 'Hindi · Where is the bus stop?' : 'Listening…'}</T></Pop>
        </>}
        {tab === 1 && <>
          <View style={{ width: '100%', maxWidth: 320, borderRadius: 18, borderWidth: 2, borderColor: c.ink, padding: 22, gap: 6, overflow: 'hidden' }}>
            <T kind="script" center>{way.native}</T>
            {at < 3 && <View style={{ position: 'absolute', left: 0, right: 0, height: 3, top: `${8 + at * 38}%`, backgroundColor: c.accent }} />}
          </View>
          <Pop show={at >= 3 ? 'read' : 'scan'}>
            <T kind="eyebrow" center>{at >= 3 ? 'Read and translated' : 'Reading the sign'}</T>
            <T kind="heading" center>{at >= 3 ? 'Where is the bus stop?' : ' '}</T>
          </Pop>
        </>}
        {tab === 2 && <>
          <T kind="heading" center>Thank you</T>
          <Pop show={lang}>
            <T kind="eyebrow" center>{LANGUAGES[lang]}</T>
            <T kind="hero" center>{hello.native}</T>
            <T kind="small" center>{hello.roman !== hello.native ? hello.roman : ' '}</T>
          </Pop>
          <T kind="small" center>Built-in phrases work offline.</T>
        </>}
        {tab === 3 && <>
          <T kind="eyebrow">Flashcard</T>
          <Pop show={at >= 3 ? 'back' : 'front'}>
            <T kind="script" center>{at >= 3 ? 'Where is the bus stop?' : way.native}</T>
            <T kind="small" center>{at >= 3 ? 'You got it. It comes back later.' : way.roman}</T>
          </Pop>
          <Row style={{ justifyContent: 'center' }}>
            <Button label="Still learning" onPress={() => { setHeld(true); setPaused(true); setStep(0) }} />
            <Button kind="primary" icon="check" label="I know it" onPress={() => { setHeld(true); setPaused(true); setStep(3) }} />
          </Row>
        </>}
      </Card>
    </Swipe>
    <T color={c.muted}>{now.text}</T>
    <Row>
      <Button kind="primary" icon="arrow-right" label={'Try ' + now.name} onPress={() => onTry(now.name.toLowerCase())} />
      {!reduced && <Button icon={paused ? 'play' : 'pause'} label={paused ? 'Play' : 'Pause'} onPress={() => { setPaused(!paused); setHeld(false) }} />}
    </Row>
  </View>
}
