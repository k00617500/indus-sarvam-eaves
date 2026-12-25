import { useRouter } from 'expo-router'
import { useWindowDimensions, View } from 'react-native'
import { WorldMap } from '../../src/motion/WorldMap'
import { LANGUAGES, type Lang } from '../../src/core/places'
import { LearnPicker } from '../../src/features/LearnPicker'
import { Bar, Button, Card, Row, Screen, T } from '../../src/design/ui'
import { PlacePicker } from '../../src/features/PlacePicker'
import { WorldLanguages } from '../../src/features/WorldLanguages'
import { useTheme } from '../../src/design/theme'
import { useApp } from '../../src/state'

export default function Explore() {
  const app = useApp()
  const c = useTheme()
  const { width } = useWindowDimensions()
  const router = useRouter()
  const set = (target: Lang | '') => app.update(d => ({ profile: { ...d.profile, target } }))
  return (
    <Screen width={1080} eyebrow="Explore" title="Places and languages">
      <View style={{ borderRadius: 32, overflow: 'hidden', backgroundColor: c.soft, paddingVertical: 12 }}><WorldMap width={width >= 900 ? Math.min(1080, width - 300) : width - 40} /></View>
      <Card>
        <T kind="heading">What you may hear near {app.data.profile.place}</T>
        <T kind="small">A rough starting guess, updated by the clips you record. It says nothing about any one person.</T>
        {app.belief.slice(0, 4).map(b => <Row key={b.lang}><T style={{ width: 90 }}>{LANGUAGES[b.lang]}</T><Bar value={b.p} label={`Chance of ${LANGUAGES[b.lang]}`} /><T kind="small">{Math.round(b.p * 100)}%</T></Row>)}
      </Card>
      <Card><T kind="heading">Where are you?</T><PlacePicker /></Card>
      <Card>
        <T kind="heading">Language you are learning</T>
        <LearnPicker value={app.data.profile.target} auto="Follow my location" onPick={set} />
      </Card>
      <WorldLanguages />
      <Button icon="arrow-left" label="Back to Discover" onPress={() => router.navigate('/app')} />
    </Screen>)
}
