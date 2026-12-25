import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { WorldMap } from '../../src/motion/WorldMap'
import { LearnPicker } from '../../src/features/LearnPicker'
import { Button, Card, Screen, T } from '../../src/design/ui'
import { PlacePicker } from '../../src/features/PlacePicker'
import { WorldLanguages } from '../../src/features/WorldLanguages'

export default function Explore() {
  const [width, setWidth] = useState(0)
  const router = useRouter()
  return (
    <Screen width={1080} eyebrow="Explore" title="Places and languages">
      <Card tone="aqua" style={{ padding: 0, overflow: 'hidden' }}><View onLayout={e => setWidth(e.nativeEvent.layout.width)}>{width > 0 && <WorldMap width={width} />}</View></Card>
      <Card>
        <T kind="heading">What would you like to learn?</T>
        <LearnPicker />
        <Button kind="primary" label="Back to Discover" onPress={() => router.navigate('/app')} />
      </Card>
      <Card><T kind="heading">Exploring a region</T><PlacePicker /></Card>
      <WorldLanguages />

    </Screen>)
}
