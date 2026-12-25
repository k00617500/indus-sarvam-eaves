import { useRouter } from 'expo-router'
import { useWindowDimensions, View } from 'react-native'
import { WorldMap } from '../../src/motion/WorldMap'
import { LANGUAGES, NATIVE_NAMES, type Lang } from '../../src/core/places'
import { PACK_LANGS } from '../../src/content/phrases'
import { Bar, Button, Card, Row, Screen, T } from '../../src/design/ui'
import { PlacePicker } from '../../src/features/PlacePicker'
import { useApp } from '../../src/state'

export default function Explore() {
  const app = useApp()
  const { width } = useWindowDimensions()
  const router = useRouter()
  const set = (target: Lang | '') => app.update(d => ({ profile: { ...d.profile, target } }))
  return (
    <Screen title="Places and languages">
      <View style={{ borderRadius: 32, overflow: 'hidden', backgroundColor: '#0E0F13', paddingVertical: 12 }}><WorldMap width={Math.min(680, width - 40 - (width >= 900 ? 220 : 0))} /></View>
      <Card>
        <T kind="heading">What you may hear near {app.data.profile.place}</T>
        <T kind="small">A rough starting guess, updated by the clips you record. It says nothing about any one person.</T>
        {app.belief.slice(0, 4).map(b => <Row key={b.lang}><T style={{ width: 90 }}>{LANGUAGES[b.lang]}</T><Bar value={b.p} label={`Chance of ${LANGUAGES[b.lang]}`} /><T kind="small">{Math.round(b.p * 100)}%</T></Row>)}
      </Card>
      <Card><T kind="heading">Where are you?</T><PlacePicker /></Card>
      <Card>
        <T kind="heading">Language you are learning</T>
        <Button label="Follow my location" selected={!app.data.profile.target} onPress={() => set('')} />
        {(Object.keys(LANGUAGES) as Lang[]).map(l => <Button key={l} selected={app.data.profile.target === l}
          label={`${LANGUAGES[l]} · ${NATIVE_NAMES[l]} · ${(PACK_LANGS as readonly Lang[]).includes(l) ? 'built-in phrases' : 'needs a key'}`} onPress={() => set(l)} />)}
      </Card>
      <Button icon="arrow-left" label="Back to Discover" onPress={() => router.navigate('/app')} />
    </Screen>)
}
