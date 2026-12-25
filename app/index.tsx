import { Preview } from '../src/features/Preview'
import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { Platform, Pressable, useWindowDimensions, View } from 'react-native'
import { GlassPage } from '../src/design/GlassPage'
import { Button, Note, Row, T, Wordmark } from '../src/design/ui'
import { useTheme } from '../src/design/theme'
import { Globe, greeting } from '../src/motion/Globe'
import { HelloTicker } from '../src/motion/Hello'
import { Cross } from '../src/motion/Cross'
import { Reveal } from '../src/motion/Reveal'
import { WorldMap } from '../src/motion/WorldMap'
import { ThemeToggle } from '../src/features/ThemeToggle'
import { useInstall } from '../src/platform/install'
import { useApp } from '../src/state'

const TOOLS = [
  ['Listen', 'Record a short clip, with permission. Eaves names the likely language, shows the meaning and picks words worth keeping.'],
  ['Scan', 'Photograph a sign or menu. The text is read by AI, or offline in your browser, and you can correct it before translating.'],
  ['Translate', 'Say it in English or Filipino. Show the answer full screen, or play it aloud.'],
  ['Learn', 'Short practice that brings back what you miss and picks the next scene for you.'],
] as const

export default function Landing() {
  const router = useRouter()
  const app = useApp()
  const c = useTheme()
  const { width, height } = useWindowDimensions()
  const short = height < 500 && width > height
  const wide = width >= 880 || (short && width >= 560)
  const pad = width < 390 ? 14 : 24
  const page = Math.min(1180, width) - pad * 2
  const { how, install } = useInstall()
  const [showHow, setShowHow] = useState(false)
  const [tool, setTool] = useState(0)
  const [city, setCity] = useState(-1)
  const open = () => router.push(app.data.onboarded ? '/app' : '/onboarding')
  return <GlassPage header={
    <Row style={{ justifyContent: 'space-between', width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: pad, paddingVertical: 12, flexWrap: 'nowrap' }}>
      <Wordmark />
      <Row style={{ flexWrap: 'nowrap' }}><ThemeToggle />{width >= 520 && <Button kind="plain" label="Privacy" onPress={() => router.push('/privacy')} />}<Button kind="primary" label="Open Eaves" style={{ paddingHorizontal: width < 390 ? 12 : 20 }} onPress={open} /></Row>
    </Row>
  } content={{ maxWidth: 1180, paddingHorizontal: pad, paddingVertical: wide ? 48 : 32, gap: wide ? 58 : 34, overflow: 'hidden' }}>
    <View style={{ flexDirection: wide ? 'row' : 'column-reverse', gap: wide ? 12 : 16, alignItems: wide ? 'center' : 'stretch' }}>
      <View style={{ flex: wide ? 1.22 : undefined, gap: 20 }}>
        <Reveal><T kind="hero" style={wide ? { fontSize: page * .071, lineHeight: page * .074, letterSpacing: -2 } : { fontSize: Math.min(page * .135, 65), lineHeight: Math.min(page * .148, 70) }}>The world speaks.{'\n'}<T kind="hero" color={c.accent} style={{ fontSize: wide ? page * .071 : Math.min(page * .135, 65), lineHeight: wide ? page * .074 : Math.min(page * .148, 70), letterSpacing: -2 }}>Now you can, too.</T></T></Reveal>
        <Reveal index={1}><T color={c.muted} style={{ maxWidth: 450, fontSize: wide ? 20 : 17, lineHeight: wide ? 30 : 25 }}>Understand what you hear, read the signs around you and practise what to say back.</T></Reveal>
        <Reveal index={2} style={{ gap: 12 }}>
          <Row><Button kind="primary" icon="arrow-right" label="Open Eaves" onPress={open} />
            <Button icon="download" label="Install Eaves" onPress={() => install ? install() : setShowHow(!showHow)} /></Row>
          {showHow && <Note text={how} />}
          <T kind="small">Free, with no account.</T>
        </Reveal>
      </View>
      <Reveal index={1} style={{ alignItems: 'center', flex: wide ? 1 : undefined }}>
        <Globe size={short ? Math.max(180, height - 130) : wide ? page * .43 : Math.min(296, page)} show={city} />
        {Platform.OS === 'web' && <Button kind="plain" icon="globe" label={city < 0 ? 'Drag to spin, or tap to meet a city' : greeting(city)} onPress={() => setCity(city + 1)} />}
      </Reveal>
    </View>
    <HelloTicker />
    <Reveal><Preview width={page} /></Reveal>
    <View>
      {TOOLS.map(([name, text], i) => <Reveal key={name} index={i} style={{ borderTopWidth: 1, borderColor: c.line }}>
        <Pressable accessibilityRole="button" accessibilityLabel={name} aria-expanded={tool === i} accessibilityState={{ expanded: tool === i }} onPress={() => setTool(tool === i ? -1 : i)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: wide ? 24 : 18 }}>
          <T kind="title">{name}</T>
          <Cross open={tool === i} color={c.accent} />
        </Pressable>
        {tool === i && <Reveal style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', gap: 18, paddingBottom: 26 }}>
          <T color={c.muted} style={{ flex: wide ? 1 : undefined, maxWidth: 620 }}>{text}</T>
          <Button icon="arrow-right" label={`Try ${name}`} onPress={() => router.push(app.data.onboarded ? (`/app/${name.toLowerCase()}` as Href) : '/onboarding')} />
        </Reveal>}
      </Reveal>)}
    </View>
    <View style={{ gap: 18 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T kind="title">Pin where you heard it</T>
        <Button label="Open the map" icon="map-pin" onPress={() => router.push('/app/journal')} />
      </Row>
      <WorldMap width={page} />
    </View>
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: 24 }}>
      <View style={{ flex: wide ? 1 : undefined, gap: 8 }}>
        <T kind="heading">Made for</T>
        <T>Travellers, students, people moving for work, and anyone who wants to talk to the person in front of them: autos, shops, landlords, meals and asking the way.</T>
      </View>
      <View style={{ flex: wide ? 1 : undefined, gap: 8 }}>
        <T kind="heading">Yours stays yours</T>
        <T>Progress is kept on your device. Built-in phrases and practice work without any account. Listening, scanning, open translation and spoken phrases go through the eaves service on Vercel to Sarvam, and only then is audio, a photo or text sent. Community posts are public and stored on Vercel. Map pictures come from CARTO.</T>
      </View>
    </View>
    <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderColor: c.line, paddingTop: 16 }}>
      <Wordmark /><Button kind="plain" label="Help and privacy" onPress={() => router.push('/privacy')} />
    </Row>
  </GlassPage>
}
