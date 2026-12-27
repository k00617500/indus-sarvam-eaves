import { Welcome, WELCOME } from '../src/features/Welcome'
import { InterfacePicker } from '../src/features/InterfacePicker'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { SCENES } from '../src/content/phrases'
import { PURPOSES } from '../src/core/data'
import { LANGUAGES, NATIVE_NAMES } from '../src/core/places'
import { Bar, Button, Card, Row, T } from '../src/design/ui'
import { useTheme } from '../src/design/theme'
import { Swipe } from '../src/motion/Swipe'
import { Reveal } from '../src/motion/Reveal'
import { PlacePicker } from '../src/features/PlacePicker'
import { ProfilePhoto } from '../src/features/ProfilePhoto'
import { AboutFields, LanguageFields, PreferenceFields, PurposeFields } from '../src/features/ProfileFields'
import { GenderFields, VoicePicker } from '../src/features/VoicePicker'
import { VoiceSetup } from '../src/features/VoiceSetup'
import { PlayerBar } from '../src/features/Player'
import { GlassPage } from '../src/design/GlassPage'
import { useApp } from '../src/state'

const STEPS = [
  ['The world speaks. Now you can, too.', 'Eaves helps you hear, understand and speak the language around you.'],
  ['Make your profile', 'Pick an animal with a famous voice, or use your own photo. You can change it later.'],
  ['How do you identify?', 'Optional. We use it only to sort the voices you can choose from.'],
  ['Choose your voice', 'This voice reads translations and phrases aloud. Listen to the samples, then choose the one you like.'],
  ['Your languages', 'Select as many as you like. You can change these later.'],
  ['What brings you to Eaves?', 'Pick any. This changes which scenes come first.'],
  ['Where are you exploring?', 'This only suggests a language. People anywhere speak many.'],
  ['How do you like to learn?', 'You can change all of this later.'],
  ['Speak other languages in your own voice', 'Optional. Read one sentence and Sarvam reads your translations in your voice. You can also do this later in Settings.'],
  ['Your first conversation starts here', 'A few minutes of practice can make the next hello easier.'],
] as const

export default function Onboarding() {
  const app = useApp()
  const router = useRouter()
  const c = useTheme()
  const { step: raw } = useLocalSearchParams<{ step?: string }>()
  const page = Math.min(STEPS.length + WELCOME.length - 2, Math.max(0, Math.trunc(Number(raw)) || 0))
  const step = page - WELCOME.length + 1
  const go = (n: number) => router.setParams({ step: String(n + WELCOME.length - 1) })
  const finish = () => { app.update(() => ({ onboarded: true })); router.replace('/app') }
  if (step <= 0) return <Welcome key={page} page={page} go={n => router.setParams({ step: String(n) })} />
  const [title, lead] = STEPS[step]!
  const p = app.data.profile
  const scene = app.recommend(() => 0.5)
  return (
    <View style={{ flex: 1 }}><GlassPage key={step} header={
      <Row style={{ width: '100%', alignSelf: 'center', maxWidth: 560, paddingHorizontal: 24, paddingVertical: 12, flexWrap: 'nowrap', gap: 16 }}>
        <Bar value={(page + 1) / (STEPS.length + WELCOME.length - 1)} label="Setup progress" />
        <T kind="small">{page + 1} of {STEPS.length + WELCOME.length - 1}</T>

      </Row>
    } content={{ flexGrow: 1, maxWidth: 560, padding: 24, gap: 20 }}>
      <Swipe left={step < STEPS.length - 1 ? { label: 'Next', icon: 'arrow-right', run: () => go(step + 1) } : undefined}
        right={step > 0 ? { label: 'Back', icon: 'arrow-left', run: () => go(step - 1) } : undefined}>
        <Reveal key={step} style={{ gap: 12, paddingVertical: 8 }}>
          <T kind="title">{title}</T>
          <T color={c.muted}>{lead}</T>
        </Reveal>
      </Swipe>
      {step === 1 && <Reveal key="f1" index={2}><View style={{ gap: 20 }}><ProfilePhoto /><AboutFields /></View></Reveal>}
      {step === 2 && <Reveal key="f2" index={2}><GenderFields /></Reveal>}
      {step === 3 && <Reveal key="f3" index={2}><VoicePicker /></Reveal>}
      {step === 4 && <Reveal key="f4" index={2}><><InterfacePicker /><LanguageFields /></></Reveal>}
      {step === 5 && <Reveal key="f5" index={2}><PurposeFields /></Reveal>}
      {step === 6 && <Reveal key="f6" index={2}><PlacePicker /></Reveal>}
      {step === 7 && <Reveal key="f7" index={2}><PreferenceFields /></Reveal>}
      {step === 8 && <Reveal key="f8" index={2}><VoiceSetup /></Reveal>}
      {step === 9 && <Card tone="soft">
        <T kind="heading">{p.name ? p.name + ', let’s' : 'Let’s'} speak {LANGUAGES[app.lang]} · {NATIVE_NAMES[app.lang]}</T>
        <T>Start with {scene.scene === 'greet' ? 'a greeting you can use today' : SCENES[scene.scene].toLowerCase()}{p.place && !/^(Worldwide|Somewhere)/.test(p.place) ? ' in ' + p.place : ''}. Listen to the phrase, say it aloud, then try it from memory.</T>
        {p.native && <T>You already speak {[p.native, ...p.also].join(', ')}. Use what you know to spot familiar words.</T>}
        {p.purposes.length > 0 && <T>We’ll focus on phrases for {p.purposes.map(x => PURPOSES[x]?.label.toLowerCase()).join(', ')}.</T>}
        <T kind="strong">Your first practice takes {p.minutes} minutes.</T>
      </Card>}
      <View style={{ flexGrow: 1 }} />
      {step === 1 && <Button kind="plain" label="Explore without setup" onPress={finish} />}
      <Row style={{ justifyContent: 'space-between' }}>
        <Button kind="plain" icon="arrow-left" label="Back" onPress={() => go(step - 1)} />
        <Row>
          {step > 0 && step < 9 && <Button kind="plain" label="Skip" onPress={() => go(step + 1)} />}
          <Button kind="primary" label={step === 9 ? 'Start exploring' : 'Continue'} onPress={() => (step === 9 ? finish() : go(step + 1))} />
        </Row>
      </Row>
    </GlassPage><PlayerBar /></View>)
}
