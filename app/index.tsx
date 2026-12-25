import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { Animated, ScrollView, useWindowDimensions, View } from 'react-native'
import { PHRASES } from '../src/content/phrases'
import { PACKS } from '../src/content/phrases'
import { Button, Note, Panel, Row, T, Wordmark } from '../src/design/ui'
import { useTheme } from '../src/design/theme'
import { Globe } from '../src/motion/Globe'
import { Mosaic } from '../src/motion/Mosaic'
import { HelloTicker, HelloTurn } from '../src/motion/Hello'
import { fx } from '../src/motion/fx'
import { Reveal } from '../src/motion/Reveal'
import { WorldMap } from '../src/motion/WorldMap'
import { ThemeToggle } from '../src/features/ThemeToggle'
import { useInstall } from '../src/platform/install'
import { useApp } from '../src/state'

const FEATURES = [
  ['Listen', 'Record a short clip, with permission. Eaves names the likely language, shows the meaning and picks words worth keeping.'],
  ['Scan', 'Photograph a sign or menu. The text is read in your browser, and you can correct it before translating.'],
  ['Translate', 'Say it in English or Filipino. Show the answer full screen, or play it aloud.'],
  ['Learn', 'Short practice that brings back what you miss and picks the next scene for you.'],
] as const

export default function Landing() {
  const router = useRouter()
  const app = useApp()
  const c = useTheme()
  const { width } = useWindowDimensions()
  const wide = width >= 900
  const page = Math.min(1120, width) - (width >= 900 ? 48 : 24)
  const { how, install } = useInstall()
  const [showHow, setShowHow] = useState(false)
  const scrolled = useRef(new Animated.Value(0)).current
  const progress = useRef(new Animated.Value(0)).current
  const open = () => router.push(app.data.onboarded ? '/app' : '/onboarding')
  const sample = PHRASES.find(p => p.id === 'market0')!
  const said = PACKS['hi-IN']![sample.id]!
  return (
    <ScrollView stickyHeaderIndices={[0]} scrollEventThrottle={16}
      onScroll={e => { const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent; scrolled.setValue(contentOffset.y); progress.setValue(contentOffset.y / Math.max(1, contentSize.height - layoutMeasurement.height)) }}>
      <View {...fx('glass')} style={{ backgroundColor: c.bg + 'CC' }}>
        <Row style={{ justifyContent: 'space-between', width: '100%', maxWidth: 1120, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 12, flexWrap: 'nowrap' }}>
          <Wordmark />
          <Row style={{ flexWrap: 'nowrap' }}><ThemeToggle />{width >= 520 && <Button kind="plain" label="Privacy" onPress={() => router.push('/privacy')} />}<Button kind="primary" label="Open Eaves" onPress={open} /></Row>
        </Row>
        <View style={{ height: 2, overflow: 'hidden' }}><Animated.View style={{ height: 2, width: '100%', backgroundColor: c.accent, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-width, 0], extrapolate: 'clamp' }) }] }} /></View>
      </View>
      <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', padding: wide ? 24 : 12, gap: 48, overflow: 'hidden' }}>
      <View style={{ paddingTop: wide ? 64 : 24, paddingHorizontal: 12, gap: 20 }}>
        <Reveal><T kind="eyebrow" color={c.muted}>Eaves for the first days</T></Reveal>
        <Reveal index={1}><T kind="hero" style={wide ? { fontSize: 104, lineHeight: 104, letterSpacing: -3, maxWidth: 900 } : { fontSize: 48, lineHeight: 50 }}>The world speaks. Now you can, too.</T></Reveal>
        <Reveal index={2}><View style={{ flexDirection: wide ? 'row' : 'column', gap: 24, alignItems: wide ? 'flex-end' : 'stretch', justifyContent: 'space-between' }}>
          <T color={c.muted} style={{ maxWidth: 520, fontSize: wide ? 20 : 17, lineHeight: wide ? 30 : 26 }}>Hear it. Understand it. Speak it. A pocket companion for the first days somewhere you do not know the language, starting with India.</T>
          <Row><Button kind="primary" icon="arrow-right" label="Open Eaves" onPress={open} />
            <Button icon="download" label="Install Eaves" onPress={() => (install ? install() : setShowHow(true))} /></Row>
        </View></Reveal>
        {showHow && <Note text={how} />}
        <T kind="small">Free to open. No account.</T>
      </View>
      <Reveal index={3}><View>
        <Mosaic height={wide ? 420 : 260} />
        <View style={{ marginTop: wide ? -130 : -70, marginHorizontal: wide ? 160 : 16, padding: 24, borderRadius: 24, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, gap: 8 }}>
          <T kind="eyebrow" color={c.muted}>Say hello</T>
          <HelloTurn />
        </View>
      </View></Reveal>
      <Reveal><View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'center', gap: 24 }}>
        <View style={{ flex: wide ? 1 : undefined, gap: 12, paddingHorizontal: 12 }}>
          <T kind="eyebrow" color={c.muted}>Wherever you land</T>
          <T kind="title" style={wide ? { fontSize: 54, lineHeight: 57, letterSpacing: -1.4 } : undefined}>Turn the globe. Every place has its own way of saying hello.</T>
          <T kind="small">Drag it to spin.</T>
        </View>
        <Animated.View style={{ transform: [{ translateY: scrolled.interpolate({ inputRange: [300, 1100], outputRange: [40, -20], extrapolate: 'clamp' }) }] }}>
          <Globe size={wide ? Math.min(480, page * 0.45) : Math.min(340, page - 24)} />
        </Animated.View>
      </View></Reveal>
      <Reveal><HelloTicker /></Reveal>
      <View style={{ backgroundColor: c.soft, borderRadius: 24, overflow: 'hidden', paddingVertical: 32, gap: 8, alignItems: 'center' }}>
        <T kind="eyebrow" color={c.accent} center>Where it starts</T>
        <T kind="title" center style={{ paddingHorizontal: 20 }}>From Manila to anywhere in India</T>
        <T kind="small" center style={{ paddingHorizontal: 20 }}>One traveller, ten languages to listen for.</T>
        <WorldMap width={page} />
      </View>
      <Reveal>
        <Panel>
          <T kind="eyebrow" color={c.stageMuted}>At the market · Hindi</T>
          <T kind="title" color={c.onStage}>{sample.en}</T>
          <T kind="script" color={c.onStage} style={{ marginTop: 16 }}>{said.native}</T>
          <T color={c.stageMuted}>{said.roman}</T>
          <T kind="small" color={c.stageMuted} style={{ marginTop: 16 }}>{sample.fil}</T>
        </Panel>
      </Reveal>
      <View style={{ gap: 0 }}>
        <Reveal><View style={{ gap: 8, paddingBottom: 24 }}>
          <T kind="eyebrow">What it does</T>
          <T kind="title" style={wide ? { fontSize: 54, lineHeight: 57, letterSpacing: -1.1 } : undefined}>Hear it, understand it, speak it.</T>
        </View></Reveal>
        {FEATURES.map(([name, text], i) => <Reveal key={name} index={i}><View style={{ flexDirection: wide ? 'row' : 'column', gap: 8, paddingVertical: 28, borderTopWidth: 1, borderColor: c.line }}>
          <T kind="small" style={{ width: 40 }}>{`0${i + 1}`}</T>
          <T kind="title" style={wide ? { width: 260 } : undefined}>{name}</T>
          <T style={{ flex: wide ? 1 : undefined }}>{text}</T>
        </View></Reveal>)}
      </View>
      <Reveal><View style={{ flexDirection: wide ? 'row' : 'column', gap: 32 }}>
        <View style={{ flex: wide ? 1 : undefined, gap: 8 }}>
          <T kind="heading">Made for</T>
          <T>Travellers, students, people moving for work, and anyone who wants to talk to the person in front of them: autos, shops, landlords, meals and asking the way.</T>
        </View>
        <View style={{ flex: wide ? 1 : undefined, gap: 8 }}>
          <T kind="heading">Yours stays yours</T>
          <T>There is no eaves server. Progress is kept on your device. Built-in phrases, practice and sign reading work without any account. Listening and open translation use your own Sarvam key, and only then is audio or text sent to Sarvam.</T>
        </View>
      </View></Reveal>
      <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderColor: c.line, paddingTop: 16 }}>
        <T kind="small">eaves · a hackathon project</T>
        <Row><Button kind="plain" label="Help and privacy" onPress={() => router.push('/privacy')} /></Row>
      </Row>
      </View>
    </ScrollView>)
}
