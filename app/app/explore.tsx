import { useState } from 'react'
import { View } from 'react-native'
import { WorldMap } from '../../src/motion/WorldMap'
import { LearnPicker } from '../../src/features/LearnPicker'
import { Card, Screen, T } from '../../src/design/ui'
import { Tabs } from '../../src/design/Tabs'
import { PlacePicker } from '../../src/features/PlacePicker'
import { WorldLanguages } from '../../src/features/WorldLanguages'

export default function Explore() {
  const [width, setWidth] = useState(0)
  const [part, setPart] = useState<'learn' | 'place' | 'all'>('learn')
  return (
    <Screen width={1080} title="Places and languages">
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>{width > 0 && <WorldMap width={width} />}</View>
      <Tabs label="explore sections" tabs={[['learn', 'Learn'], ['place', 'Where you are'], ['all', 'All languages']] as const} open={part} onOpen={setPart} />
      {part === 'learn' && <Card><T kind="heading">What would you like to learn?</T><LearnPicker /></Card>}
      {part === 'place' && <Card><T kind="heading">Where are you exploring?</T><PlacePicker /></Card>}
      {part === 'all' && <WorldLanguages />}

    </Screen>)
}
