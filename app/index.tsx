import { Preview } from '../src/features/Preview'
import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { GlassPage } from '../src/design/GlassPage'
import { Button, Card, Row, T, Wordmark } from '../src/design/ui'
import { BuiltWith } from '../src/features/BuiltWith'
import { LiveCount } from '../src/features/LiveCount'
import { MusicButton } from '../src/features/MusicButton'
import { RollingLine } from '../src/features/RollingLine'
import { serif } from '../src/design/theme'
import { thin, useTheme } from '../src/design/theme'
import { Globe } from '../src/motion/Globe'
import { PINS } from '../src/motion/pins'
import { nameOf } from '../src/core/languages'
import { PlayerBar } from '../src/features/Player'
import { say } from '../src/features/useSay'
import { HelloTicker } from '../src/motion/Hello'
import { Cross } from '../src/motion/Cross'
import { Reveal } from '../src/motion/Reveal'
import { WorldMap } from '../src/motion/WorldMap'
import { ScrollStrip } from '../src/design/ScrollStrip'
import { ANIMALS, REGIONS, animalOf } from '../src/core/animals'
import { Creature, Portrait } from '../src/features/Creature'
import { InstallButton } from '../src/features/Install'
import { callOf } from '../src/platform/calls'
import { TIERS } from '../src/core/ladder'
import { useApp } from '../src/state'
import { useLock } from '../src/features/DeviceLock'
import { PHRASES } from '../src/content/phrases'
import { WORLD } from '../src/core/world'

const TOOLS = [
  ['Listen', 'Record what you hear. Eaves names the language, writes the words down, shows the meaning and keeps the recording on your device.'],
  ['Scan', 'Point the camera at signs or a menu. Each text gets its own box, language and translation, and you can correct it.'],
  ['Translate', 'Type or speak in any language. Read the answer, show it full screen, or play it in your own voice.'],
  ['Learn', 'Short practice that brings back what you miss and picks the next scene for you.'],
] as const


const NUMBERS = [
  [WORLD.length.toLocaleString('en'), 'Languages to explore', 'Search one, hear it, start a lesson', 'violet'], ['22', 'Indian languages heard', 'Written down and translated by Sarvam', 'blue'],
  [String(PHRASES.length), 'Phrases in every pack', 'From hello to emergencies', 'rose'], ['50', 'Levels to climb', 'With a new daily challenge for everyone', 'aqua'],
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
  const heroSize = wide ? page * .071 : Math.min(page * .135, 65), heroLine = wide ? page * .082 : Math.min(page * .16, 76)
  const [pet, setPet] = useState('fox')
  const region = animalOf(pet)!.region
  const choices = ANIMALS.filter(a => a.region === region)
  const choosePet = (id: string) => { setPet(id); callOf(animalOf(id)!); setCall(n => n + 1) }
  const [call, setCall] = useState(0)
  const [tool, setTool] = useState(0)
  const [city, setCity] = useState(-1)
  const [area, setArea] = useState('')
  const [home, setHome] = useState(0)
  const pin = PINS[city]
  const back = () => { setCity(-1); setArea(''); setHome(home + 1) }
  const { open: unlocked } = useLock()
  const open = () => router.push(unlocked && app.data.onboarded ? '/app' : '/start')
  return <View style={{ flex: 1 }}><GlassPage bare header={
    <Row style={{ justifyContent: 'space-between', width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: pad, paddingVertical: 12, flexWrap: 'nowrap' }}>
      <Wordmark />
      <LiveCount />
      <Row style={{ flexWrap: 'nowrap' }}><MusicButton />{width >= 520 && <Button kind="plain" label="Privacy" onPress={() => router.push('/privacy')} />}<Button kind="primary" label="Open Eaves" style={{ paddingHorizontal: width < 390 ? 12 : 20 }} onPress={open} /></Row>
    </Row>
  } content={{ maxWidth: 1180, paddingHorizontal: pad, paddingVertical: wide ? 48 : 32, gap: wide ? 58 : 34, overflow: 'hidden' }}>
    <View style={{ flexDirection: wide ? 'row' : 'column-reverse', gap: wide ? 12 : 16, alignItems: wide ? 'center' : 'stretch' }}>
      <View style={{ flex: wide ? 1.22 : undefined, gap: 20 }}>
        <Reveal>
          <T kind="hero" style={{ fontSize: heroSize, lineHeight: heroLine, letterSpacing: -2 }}>The world speaks.</T>
          <RollingLine size={heroSize} height={heroLine} color={c.accent} font={serif} />
        </Reveal>
        <Reveal index={1}><T color={c.muted} style={{ maxWidth: 450, fontSize: wide ? 20 : 17, lineHeight: wide ? 30 : 25 }}>Understand what you hear, read the signs around you and practice what to say back.</T></Reveal>
        <Reveal index={2} style={{ gap: 12 }}>
          <Row><Button kind="primary" icon="arrow-right" label="Open Eaves" onPress={open} />
            <InstallButton /></Row>
          <T kind="small">Free, with no account.</T>
        </Reveal>
      </View>
      <Reveal index={1} style={{ alignItems: 'center', flex: wide ? 1 : undefined }}>
        <Globe size={short ? Math.max(180, height - 130) : wide ? Math.min(500, page * .43) : Math.min(320, page)} show={city} home={home} onArea={setArea} onPick={i => { setCity(i); setArea('') }} />
        <View accessibilityLiveRegion="polite" style={{ minHeight: 76, alignItems: 'center', gap: 4 }}>
          {pin ? <><T kind="label">{pin.city}, {pin.country}</T><Row style={{ justifyContent: 'center' }}><Button kind="plain" icon="volume-2" label={`${pin.hello} · ${nameOf(pin.lang)}`} onPress={() => void say(pin.hello, pin.lang)} /><Button kind="plain" icon="chevron-right" label="Next place" onPress={() => setCity((city + 1) % PINS.length)} /><Button kind="plain" icon="minimize-2" label="Zoom out" onPress={back} /></Row></>
            : area ? <><T kind="label">{area}</T><Button kind="plain" icon="minimize-2" label="Zoom out" onPress={back} /></>
            : <Button kind="plain" icon="map-pin" label="Drag to spin. Tap any place to fly there" onPress={() => setCity(0)} />}
        </View>
      </Reveal>
    </View>
    <HelloTicker />
    <Reveal><Preview width={page} /></Reveal>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>{NUMBERS.map(([value, label, about, tone], i) => <Reveal key={label} index={i} style={{ flexGrow: 1, flexBasis: page >= 900 ? '22%' : '45%', minWidth: 0 }}>
      <Card tone={tone} style={{ flexGrow: 1, minHeight: wide ? 220 : 178, padding: wide ? 24 : 18, justifyContent: 'space-between' }}><T kind="label" lines={2}>{label}</T>
        <View><T style={{ fontFamily: thin, fontSize: wide ? 68 : 46, lineHeight: wide ? 74 : 52, letterSpacing: -2.5 }}>{value}</T><T kind="small" color="#FFFFFFCC">{about}</T></View></Card></Reveal>)}</View>
    <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'center', gap: wide ? 48 : 20 }}>
      <View style={{ alignItems: 'center', flex: wide ? 1 : undefined }}><Creature id={pet} size={wide ? 380 : Math.min(290, page)} call={call} onPress={() => { callOf(animalOf(pet)!); setCall(call + 1) }} /><T kind="heading">{animalOf(pet)!.name}</T><T kind="small">{animalOf(pet)!.fact}</T></View>
      <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 18 }}>
        <T kind="title" style={wide ? { fontSize: 50, lineHeight: 54 } : undefined}>Every continent has a voice. Pick yours.</T>
        <T color={c.muted}>Fifty animals from all seven continents, each famous for its call. Your pick learns beside you.</T>
        <ScrollStrip label="continents" selected={REGIONS.indexOf(region)}>
          {REGIONS.map(r => <Button key={r} label={r} selected={r === region} onPress={() => choosePet(ANIMALS.find(a => a.region === r)!.id)} />)}
        </ScrollStrip>
        <ScrollStrip key={region} label="animals" selected={choices.findIndex(a => a.id === pet)}>
          {choices.map(a => <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name}
            accessibilityState={{selected:pet === a.id}} aria-pressed={pet === a.id} onPress={() => choosePet(a.id)}
            style={{ alignItems:'center', width:102, gap:6, paddingVertical:10, borderRadius:16, backgroundColor:pet===a.id?c.tint:'transparent', borderWidth:1, borderColor:pet === a.id ? c.action : 'transparent' }}>
            <Portrait id={a.id} size={62} /><T kind="small" center lines={2} style={{minHeight:42}}>{a.name}</T>
          </Pressable>)}
        </ScrollStrip>
      </View>
    </View>
    <View style={{ gap: 18 }}>
      <Row style={{ justifyContent: 'space-between' }}><T kind="title">Fifty levels, three hearts</T><Button icon="zap" label="Play level 1" onPress={() => router.push('/app/challenges')} /></Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{TIERS.map((t, i) => <View key={t.name} style={{ flexGrow: 1, flexBasis: wide ? 0 : '46%', minWidth: wide ? 165 : 138, minHeight: 125, borderRadius: 18, padding: wide ? 16 : 12, gap: 7, backgroundColor: ['#57CC99', '#38A3A5', '#22577A', '#123B5D', '#0B2340'][i] }}><T kind="small" color={i ? '#E6F7EF' : '#06281C'}>Levels {i * 10 + 1} to {i * 10 + 10}</T><View><T kind="heading" color={i ? '#fff' : '#06281C'} style={{ fontSize: wide ? 23 : 20, lineHeight: 29 }}>{t.name}</T><T kind="small" color={i ? '#E6F7EF' : '#06281C'}>{['Pick the meaning.', 'Listen and choose.', 'Order the words.', 'Type from memory.', 'Beat the clock.'][i]}</T></View></View>)}</View>
    </View>
    <View>
      {TOOLS.map(([name, text], i) => <Reveal key={name} index={i} style={{ borderTopWidth: 1, borderColor: c.line }}>
        <Pressable accessibilityRole="button" accessibilityLabel={name} aria-expanded={tool === i} accessibilityState={{ expanded: tool === i }} onPress={() => setTool(tool === i ? -1 : i)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: wide ? 24 : 18 }}>
          <T kind="title">{name}</T>
          <Cross open={tool === i} color={c.accent} />
        </Pressable>
        {tool === i && <Reveal style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', gap: 18, paddingBottom: 26 }}>
          <T color={c.muted} style={{ flex: wide ? 1 : undefined, maxWidth: 620 }}>{text}</T>
          <Button icon="arrow-right" label={`Try ${name}`} onPress={() => app.data.onboarded ? router.push(`/app/${name.toLowerCase()}` as Href) : open()} />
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
        <T>Progress is kept on your device. Built-in phrases and practice work without any account. Online speech, scans and translation use Sarvam. Community posts are public. Street maps come from CARTO and OpenStreetMap.</T>
      </View>
    </View>
    <BuiltWith />
    <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderColor: c.line, paddingTop: 16 }}>
      <Wordmark /><Button kind="plain" label="Help and privacy" onPress={() => router.push('/privacy')} />
    </Row>
  </GlassPage><PlayerBar /></View>
}
