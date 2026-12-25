import { useRouter } from 'expo-router'
import { useState } from 'react'
import { ScrollView, useWindowDimensions, View } from 'react-native'
import { PHRASES } from '../src/content/phrases'
import { PACKS } from '../src/content/phrases'
import { Button, GlowCard, Note, Row, T, Wordmark } from '../src/design/ui'
import { dark, useTheme } from '../src/design/theme'
import { Globe } from '../src/motion/Globe'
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
  const page = Math.min(1040, width) - 48
  const { how, install } = useInstall()
  const [showHow, setShowHow] = useState(false)
  const open = () => router.push(app.data.onboarded ? '/app' : '/onboarding')
  const sample = PHRASES.find(p => p.id === 'market0')!
  const said = PACKS['hi-IN']![sample.id]!
  return (
    <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 1040, alignSelf: 'center', padding: 24, gap: 48 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Wordmark />
        <Row><ThemeToggle /><Button kind="plain" label="Privacy" onPress={() => router.push('/privacy')} /><Button label="Open Eaves" onPress={open} /></Row>
      </Row>
      <View style={{ flexDirection: wide ? 'row' : 'column-reverse', gap: wide ? 0 : 8, alignItems: wide ? 'center' : 'stretch' }}>
        <View style={{ flex: wide ? 1.15 : undefined, gap: 16, zIndex: 1 }}>
          <Reveal><T kind="eyebrow">Eaves for the first days</T></Reveal>
          <Reveal><T kind="hero" style={wide ? { fontSize: 84, lineHeight: 84, letterSpacing: -2.1 } : undefined}>The world speaks. Now you can, too.</T></Reveal>
          <Reveal index={1}><T color={c.muted}>Hear it. Understand it. Speak it. A pocket companion for the first days somewhere you do not know the language, starting with India.</T></Reveal>
          <Reveal index={2}><Row><Button kind="primary" icon="arrow-right" label="Open Eaves" onPress={open} />
            <Button icon="download" label="Install Eaves" onPress={() => (install ? install() : setShowHow(true))} /></Row></Reveal>
          {showHow && <Note text={how} />}
          <T kind="small">Free to open. No account.</T>
        </View>
        <Reveal index={2} style={{ alignItems: 'center', flex: wide ? 1 : undefined }}>
          <View style={{ borderRadius: 999, backgroundColor: dark.bg }}><Globe size={wide ? Math.min(480, page * 0.47) : Math.min(360, page)} /></View>
        </Reveal>
      </View>
      <View style={{ backgroundColor: '#0E0F13', borderRadius: 36, overflow: 'hidden', paddingVertical: 24, gap: 8, alignItems: 'center' }}>
        <T kind="eyebrow" color="#FF9A4D" center>Where it starts</T>
        <T kind="title" color="#FFFFFF" center style={{ paddingHorizontal: 20 }}>From Manila to anywhere in India</T>
        <T kind="small" color="#A3A1B2" center style={{ paddingHorizontal: 20 }}>One traveller, ten languages to listen for.</T>
        <WorldMap width={page} />
      </View>
      <Reveal index={3}>
        <GlowCard glow="teal">
          <T kind="small" color={c.stageMuted}>At the market · Hindi</T>
          <T kind="heading" color={c.onStage}>{sample.en}</T>
          <T kind="script" color={c.onStage} style={{ marginTop: 16 }}>{said.native}</T>
          <T color={c.stageMuted}>{said.roman}</T>
          <T kind="small" color={c.stageMuted} style={{ marginTop: 16 }}>{sample.fil}</T>
        </GlowCard>
      </Reveal>
      <View style={{ gap: 0 }}>
        <Reveal><View style={{ gap: 8, paddingBottom: 24 }}>
          <T kind="eyebrow">What it does</T>
          <T kind="title" style={wide ? { fontSize: 54, lineHeight: 57, letterSpacing: -1.1 } : undefined}>Hear it, understand it, speak it.</T>
        </View></Reveal>
        {FEATURES.map(([name, text], i) => <Reveal key={name} index={i}><View style={{ flexDirection: wide ? 'row' : 'column', gap: 8, paddingVertical: 20, borderTopWidth: 1, borderColor: c.line }}>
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
    </ScrollView>)
}
