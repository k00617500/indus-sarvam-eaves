import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Platform, useWindowDimensions, View } from 'react-native'
import { LANGUAGES } from '../src/core/places'
import { PACKS, PACK_LANGS } from '../src/content/phrases'
import { GlassPage } from '../src/design/GlassPage'
import { Glyph } from '../src/design/Glyph'
import { Button, Card, Note, Row, T, Wordmark } from '../src/design/ui'
import { useTheme } from '../src/design/theme'
import { Globe } from '../src/motion/Globe'
import { HelloTicker } from '../src/motion/Hello'
import { Reveal } from '../src/motion/Reveal'
import { Swipe } from '../src/motion/Swipe'
import { WorldMap } from '../src/motion/WorldMap'
import { ThemeToggle } from '../src/features/ThemeToggle'
import { useInstall } from '../src/platform/install'
import { useApp } from '../src/state'

const FEATURES = [
  ['mic', 'Listen', 'Record a short clip, with permission. Eaves names the likely language, shows the meaning and picks words worth keeping.'],
  ['camera', 'Scan', 'Photograph a sign or menu. The text is read by AI, or offline in your browser, and you can correct it before translating.'],
  ['repeat', 'Translate', 'Say it in English or Filipino. Show the answer full screen, or play it aloud.'],
  ['book-open', 'Learn', 'Short practice that brings back what you miss and picks the next scene for you.'],
] as const
const examples = ['es' as const, 'ja' as const, ...PACK_LANGS.filter(l => !['es', 'ja', 'en'].includes(l))]

function Market() {
  const c = useTheme()
  const { data } = useApp()
  const [i, set] = useState(() => Math.max(0, examples.findIndex(l => l === data.profile.target)))
  const lang = examples[i]!
  const line = PACKS[lang]!.greet0!
  const next = () => set(n => (n + 1) % examples.length)
  const prev = () => set(n => (n + examples.length - 1) % examples.length)
  return <Swipe left={{ label: 'Next language', icon: 'arrow-right', run: next }} right={{ label: 'Previous language', icon: 'arrow-left', run: prev }}>
    <Card tone="violet" style={{ padding: 26, gap: 16 }}>
      <T kind="eyebrow">Around the world</T>
      <T kind="heading">How do you say hello?</T>
      <Reveal key={lang} style={{ gap: 6, minHeight: 114 }}>
        <T kind="label" color={c.accent}>{LANGUAGES[lang]}</T>
        <T kind="script">{line.native}</T>
        {line.roman !== line.native && <T color={c.muted}>{line.roman}</T>}
      </Reveal>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button icon="arrow-left" label="Previous" onPress={prev} />
        <Button icon="arrow-right" label="Next" onPress={next} />
      </Row>
    </Card>
  </Swipe>
}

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
  const open = () => router.push(app.data.onboarded ? '/app' : '/onboarding')
  return <GlassPage header={
    <Row style={{ justifyContent: 'space-between', width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: pad, paddingVertical: 12, flexWrap: 'nowrap' }}>
      <Wordmark />
      <Row style={{ flexWrap: 'nowrap' }}><ThemeToggle />{width >= 520 && <Button kind="plain" label="Privacy" onPress={() => router.push('/privacy')} />}<Button kind="primary" label="Open Eaves" style={{ paddingHorizontal: width < 390 ? 12 : 20 }} onPress={open} /></Row>
    </Row>
  } content={{ maxWidth: 1180, paddingHorizontal: pad, paddingVertical: wide ? 48 : 32, gap: wide ? 58 : 34, overflow: 'hidden' }}>
    <View style={{ flexDirection: wide ? 'row' : 'column-reverse', gap: wide ? 12 : 16, alignItems: wide ? 'center' : 'stretch' }}>
      <View style={{ flex: wide ? 1.22 : undefined, gap: 20 }}>
        <Reveal><T kind="eyebrow">A pocket language companion</T></Reveal>
        <Reveal><T kind="hero" style={wide ? { fontSize: page * .071, lineHeight: page * .074, letterSpacing: -2 } : { fontSize: Math.min(page * .135, 65), lineHeight: Math.min(page * .148, 70) }}>The world speaks.{'\n'}<T kind="hero" color={c.accent} style={{ fontSize: wide ? page * .071 : Math.min(page * .135, 65), lineHeight: wide ? page * .074 : Math.min(page * .148, 70), letterSpacing: -2 }}>Now you can, too.</T></T></Reveal>
        <Reveal index={1}><T color={c.muted} style={{ maxWidth: 450, fontSize: wide ? 20 : 17, lineHeight: wide ? 30 : 25 }}>Understand what you hear, read the signs around you and practise what to say back.</T></Reveal>
        <Reveal index={2} style={{ gap: 12 }}>
          <Row><Button kind="primary" icon="arrow-right" label="Open Eaves" onPress={open} />
            <Button icon="download" label="Install Eaves" onPress={() => install ? install() : setShowHow(!showHow)} /></Row>
          {showHow && <Note text={how} />}
          <T kind="small">Free to open. No account needed.</T>
        </Reveal>
      </View>
      <Reveal index={1} style={{ alignItems: 'center', flex: wide ? 1 : undefined }}>
        <Globe size={short ? Math.max(180, height - 130) : wide ? page * .43 : Math.min(296, page)} />
        {Platform.OS === 'web' && <T kind="small">Drag to spin, click a dot to see how they say hello</T>}
      </Reveal>
    </View>
    <HelloTicker />
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: 32 }}>
      <View style={{ flex: wide ? 1.3 : undefined, gap: 18 }}>
        <T kind="title">From listening to speaking</T>
        {FEATURES.map(([icon, name, text], i) => <Reveal key={name} index={i} style={{ flexDirection: 'row', gap: 16, paddingTop: 18, borderTopWidth: 1, borderColor: c.line }}>
          <Glyph name={icon} size={26} color={c.accent} />
          <View style={{ flex: 1, gap: 4 }}><T kind="heading">{name}</T><T color={c.muted}>{text}</T></View>
        </Reveal>)}
      </View>
      <View style={{ flex: wide ? 1 : undefined, justifyContent: 'center' }}><Market /></View>
    </View>
    <Card tone="aqua" style={{ padding: 0, paddingVertical: 34, gap: 8, alignItems: 'center' }}>
      <T kind="eyebrow" center>Explore the world</T>
      <T kind="title" center style={{ paddingHorizontal: 20 }}>Languages across borders</T>
      <WorldMap width={Math.min(page * .92, 820)} />
      <Button label="Explore the map" icon="map-pin" onPress={() => router.push('/app/journal')} />
    </Card>
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: 24 }}>
      <View style={{ flex: wide ? 1 : undefined, gap: 8 }}>
        <T kind="heading">Made for</T>
        <T>Travellers, students, people moving for work, and anyone who wants to talk to the person in front of them: autos, shops, landlords, meals and asking the way.</T>
      </View>
      <View style={{ flex: wide ? 1 : undefined, gap: 8 }}>
        <T kind="heading">Yours stays yours</T>
        <T>Progress is kept on your device. Built-in phrases and practice work without any account. Listening, scanning and open translation go through the eaves service on Vercel to Sarvam, and only then is audio, a photo or text sent.</T>
      </View>
    </View>
    <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderColor: c.line, paddingTop: 16 }}>
      <Wordmark /><Button kind="plain" label="Help and privacy" onPress={() => router.push('/privacy')} />
    </Row>
  </GlassPage>
}
