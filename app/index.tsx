import { Preview } from '../src/features/Preview'
import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { GlassPage } from '../src/design/GlassPage'
import { Button, Note, Row, T, Wordmark } from '../src/design/ui'
import { useTheme } from '../src/design/theme'
import { Globe } from '../src/motion/Globe'
import { PINS } from '../src/motion/pins'
import { LANGUAGES } from '../src/core/places'
import { PlayerBar } from '../src/features/Player'
import { say } from '../src/features/useSay'
import { HelloTicker } from '../src/motion/Hello'
import { Cross } from '../src/motion/Cross'
import { Reveal } from '../src/motion/Reveal'
import { WorldMap } from '../src/motion/WorldMap'
import { useInstall } from '../src/platform/install'
import { useApp } from '../src/state'

const TOOLS = [
  ['Listen', 'Record what you hear. Eaves names the language, writes the words down, shows the meaning and keeps the recording on your device.'],
  ['Scan', 'Point the camera at signs or a menu. Each text gets its own box, language and translation, and you can correct it.'],
  ['Translate', 'Type or speak in any language. Read the answer, show it full screen, or play it in your own voice.'],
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
  const [area, setArea] = useState('')
  const [home, setHome] = useState(0)
  const pin = PINS[city]
  const back = () => { setCity(-1); setArea(''); setHome(home + 1) }
  const open = () => router.push(app.data.onboarded ? '/app' : '/onboarding')
  return <View style={{ flex: 1 }}><GlassPage bare header={
    <Row style={{ justifyContent: 'space-between', width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: pad, paddingVertical: 12, flexWrap: 'nowrap' }}>
      <Wordmark />
      <Row style={{ flexWrap: 'nowrap' }}>{width >= 520 && <Button kind="plain" label="Privacy" onPress={() => router.push('/privacy')} />}<Button kind="primary" label="Open Eaves" style={{ paddingHorizontal: width < 390 ? 12 : 20 }} onPress={open} /></Row>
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
        <Globe size={short ? Math.max(180, height - 130) : wide ? Math.min(500, page * .43) : Math.min(320, page)} show={city} home={home} onArea={setArea} onPick={i => { setCity(i); setArea('') }} />
        <View accessibilityLiveRegion="polite" style={{ minHeight: 76, alignItems: 'center', gap: 4 }}>
          {pin ? <><T kind="label">{pin.city}, {pin.country}</T><Row style={{ justifyContent: 'center' }}><Button kind="plain" icon="volume-2" label={`${pin.hello} · ${LANGUAGES[pin.lang]}`} onPress={() => void say(pin.hello, pin.lang)} /><Button kind="plain" icon="chevron-right" label="Next place" onPress={() => setCity((city + 1) % PINS.length)} /><Button kind="plain" icon="minimize-2" label="Zoom out" onPress={back} /></Row></>
            : area ? <><T kind="label">{area}</T><Button kind="plain" icon="minimize-2" label="Zoom out" onPress={back} /></>
            : <Button kind="plain" icon="map-pin" label="Drag to spin. Tap any place to fly there" onPress={() => setCity(0)} />}
        </View>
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
        <Button label="Open the map" icon="map-pin" onPress={() => router.push('/app/maps')} />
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
        <T>Progress is kept on your device. Built-in phrases and practice work without any account. Online speech, scans and translation use Sarvam and Google Gemini. Community posts are public. Street maps come from OpenFreeMap and OpenStreetMap.</T>
      </View>
    </View>
    <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderColor: c.line, paddingTop: 16 }}>
      <Wordmark /><Button kind="plain" label="Help and privacy" onPress={() => router.push('/privacy')} />
    </Row>
  </GlassPage><PlayerBar /></View>
}
