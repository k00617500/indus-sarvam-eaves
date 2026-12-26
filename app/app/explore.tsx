import { useState } from 'react'
import { View } from 'react-native'
import { WorldMap } from '../../src/motion/WorldMap'
import { LearnPicker } from '../../src/features/LearnPicker'
import { Card, Grid, Screen, T } from '../../src/design/ui'
import { PlacePicker } from '../../src/features/PlacePicker'
import { WorldLanguages } from '../../src/features/WorldLanguages'

export default function Explore() {
  const [width, setWidth] = useState(0)
  return (
    <Screen width={1080} title="Places and languages">
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>{width > 0 && <WorldMap width={width} />}</View>
      <Grid>
        <Card><T kind="heading">What would you like to learn?</T><LearnPicker /></Card>
        <Card><T kind="heading">Where are you exploring?</T><PlacePicker /></Card>
      </Grid>
      <WorldLanguages />

    </Screen>)
}
