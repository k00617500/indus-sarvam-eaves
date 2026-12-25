import { Icon } from '../../src/design/Icon'
import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { Mosaic } from '../../src/motion/Mosaic'
import { DotWave } from '../../src/motion/DotWave'
import { SCENES } from '../../src/content/phrases'
import { LANGUAGES, NATIVE_NAMES } from '../../src/core/places'
import { useTheme } from '../../src/design/theme'
import { Button, Card, Panel, Screen, T, type IconName } from '../../src/design/ui'
import { useApp } from '../../src/state'

export default function Discover() {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const [next] = useState(() => app.recommend())
  const { name, place } = app.data.profile
  const wide = useWindowDimensions().width >= 900
  /** A numbered row, the way Kinly lists what it does. */
  const row = (n: string, href: Href, icon: IconName, title: string, sub: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => router.push(href)} style={{ flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 20, borderBottomWidth: 1, borderColor: c.line }}>
      <T kind="small" style={{ width: 22 }}>{n}</T>
      <View style={{ flex: 1 }}><T kind="heading">{title}</T><T kind="small">{sub}</T></View>
      <Icon name={icon} size={22} color={c.ink} />
    </Pressable>)
  return (
    <Screen width={1080} eyebrow="Discover" title={name ? `Hello, ${name}` : 'Hello'} lead={`${LANGUAGES[app.lang]} · ${NATIVE_NAMES[app.lang]} · near ${place}`}>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Listen" onPress={() => router.push('/app/listen')} style={{ flex: wide ? 1.3 : undefined }}>
          <Panel style={{ flexGrow: 1, minHeight: 300 }}>
            <T kind="eyebrow" color={c.stageMuted}>Hear it</T>
            <T kind="title" color={c.onStage}>Listen</T>
            <T kind="small" color={c.stageMuted}>Catch what is being said</T>
            <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }}><DotWave level={0} active={false} color={c.onStage} /></View>
          </Panel>
        </Pressable>
        <Card style={{ flex: wide ? 1 : undefined, justifyContent: 'space-between' }}>
          <View style={{ gap: 8 }}>
            <T kind="eyebrow">Practise next</T>
            <T kind="title">{SCENES[next.scene]}</T>
            <T kind="small">{next.why}</T>
          </View>
          <Button style={{ alignSelf: 'flex-start' }} kind="primary" icon="arrow-right" label={`Start ${app.data.profile.minutes} minutes`} onPress={() => router.push({ pathname: '/app/learn', params: { scene: next.scene } })} />
        </Card>
      </View>
      <Mosaic height={120} radius={24} />
      <View>
        {row('01', '/app/scan', 'camera', 'Scan', 'Read a sign or menu')}
        {row('02', '/app/explore', 'globe', 'Places and languages', 'What you may hear, and every language')}
        {row('03', '/app/phrasebook', 'book', 'Phrasebook', 'Phrases to keep and play aloud')}
        {row('04', '/app/progress', 'bar-chart-2', 'Your progress', app.streak > 1 ? `${app.streak} days in a row` : 'What you remember so far')}
      </View>
    </Screen>)
}
