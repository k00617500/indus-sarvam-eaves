import { useLocalSearchParams, useRouter } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { PURPOSES } from '../src/core/data'
import { LANGUAGES, NATIVE_NAMES } from '../src/core/places'
import { Bar, Button, Card, Row, T } from '../src/design/ui'
import { useTheme } from '../src/design/theme'
import { Globe } from '../src/motion/Globe'
import { Reveal } from '../src/motion/Reveal'
import { PlacePicker } from '../src/features/PlacePicker'
import { AboutFields, LanguageFields, PreferenceFields, PurposeFields } from '../src/features/ProfileFields'
import { ThemeToggle } from '../src/features/ThemeToggle'
import { useApp } from '../src/state'

const STEPS = [
  ['The world speaks. Now you can, too.', 'Eaves helps you hear, understand and speak the language around you.'],
  ['What should we call you?', 'Optional. These labels never leave your device.'],
  ['Which languages do you know?', 'And which would you like to speak?'],
  ['What brings you to Eaves?', 'Pick any. This changes which scenes come first.'],
  ['Where are you exploring?', 'This only suggests a language. People anywhere speak many.'],
  ['How do you like to learn?', 'You can change all of this later.'],
  ['Ready when you are', 'Here is what we set up.'],
] as const

export default function Onboarding() {
  const app = useApp()
  const router = useRouter()
  const c = useTheme()
  const { step: raw } = useLocalSearchParams<{ step?: string }>()
  const step = Math.min(STEPS.length - 1, Math.max(0, Number(raw) || 0))
  const go = (n: number) => router.setParams({ step: String(n) })
  const finish = () => { app.update(() => ({ onboarded: true })); router.replace('/app') }
  const [title, lead] = STEPS[step]!
  const p = app.data.profile
  const scene = app.recommend(() => 0.5)
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', padding: 24, gap: 20 }}>
      <Row style={{ flexWrap: 'nowrap', gap: 16 }}>
        <Bar value={(step + 1) / STEPS.length} label="Setup progress" />
        <T kind="small">{step + 1} of {STEPS.length}</T>
        <ThemeToggle />
      </Row>
      {step === 0 && <View style={{ alignItems: 'center' }}><Globe size={260} /></View>}
      <Reveal key={step} style={{ gap: 12 }}>
        <T kind={step === 0 ? 'hero' : 'title'}>{title}</T>
        <T color={c.muted}>{lead}</T>
      </Reveal>
      {step === 1 && <AboutFields />}
      {step === 2 && <LanguageFields />}
      {step === 3 && <PurposeFields />}
      {step === 4 && <PlacePicker />}
      {step === 5 && <PreferenceFields />}
      {step === 6 && <Card tone="soft">
        <T kind="heading">{p.name ? `Welcome, ${p.name}` : 'Welcome'}</T>
        <T>Learning {LANGUAGES[app.lang]} ({NATIVE_NAMES[app.lang]}){p.target ? '' : ', suggested from your location'}.</T>
        <T>Near {p.place}. You know {[p.native, ...p.also].join(', ')}.</T>
        <T>{p.purposes.length ? `Here for: ${p.purposes.map(x => PURPOSES[x]?.label.toLowerCase()).join(', ')}.` : 'No particular purpose chosen.'}</T>
        <T kind="strong">First up: {scene.scene === 'greet' ? 'greetings' : `the ${scene.scene} scene`}. {p.minutes} minutes.</T>
      </Card>}
      <View style={{ flexGrow: 1 }} />
      <Row style={{ justifyContent: 'space-between' }}>
        {step > 0 ? <Button kind="plain" icon="arrow-left" label="Back" onPress={() => go(step - 1)} /> : <Button kind="plain" label="Explore without setup" onPress={finish} />}
        <Row>
          {step > 0 && step < 6 && <Button kind="plain" label="Skip" onPress={() => go(step + 1)} />}
          <Button kind="primary" label={step === 0 ? 'Get started' : step === 6 ? 'Start exploring' : 'Continue'} onPress={() => (step === 6 ? finish() : go(step + 1))} />
        </Row>
      </Row>
    </ScrollView>)
}
