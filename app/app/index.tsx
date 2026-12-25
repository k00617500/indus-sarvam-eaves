import Feather from '@expo/vector-icons/Feather'
import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { SCENES } from '../../src/content/phrases'
import { LANGUAGES, NATIVE_NAMES } from '../../src/core/places'
import { useTheme, type Glow } from '../../src/design/theme'
import { Button, Card, GlowCard, Row, Screen, T, type Icon } from '../../src/design/ui'
import { useApp } from '../../src/state'

export default function Discover() {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const [next] = useState(() => app.recommend())
  const { name, place } = app.data.profile
  const action = (href: Href, icon: Icon, title: string, sub: string, glow: Glow) => (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => router.push(href)} style={({ pressed }) => ({ flex: 1, minWidth: 150, opacity: pressed ? 0.8 : 1 })}>
      <GlowCard glow={glow} style={{ flex: 1, minHeight: 190 }}>
        <Feather name={icon} size={28} color={c.onStage} />
        <View style={{ flexGrow: 1 }} />
        <T kind="heading" color={c.onStage}>{title}</T><T kind="small" color={c.stageMuted}>{sub}</T>
      </GlowCard>
    </Pressable>)
  return (
    <Screen width={1080} eyebrow="Discover" title={name ? `Hello, ${name}` : 'Hello'} lead={`${LANGUAGES[app.lang]} · ${NATIVE_NAMES[app.lang]} · near ${place}`}>
      <Row style={{ alignItems: 'stretch', gap: 12 }}>
        {action('/app/listen', 'mic', 'Listen', 'Catch what is being said', 'blue')}
        {action('/app/scan', 'camera', 'Scan', 'Read a sign or menu', 'violet')}
      </Row>
      <Card>
        <T kind="label">Practise next</T>
        <T kind="heading">{SCENES[next.scene]}</T>
        <T kind="small">{next.why}</T>
        <Button kind="primary" icon="arrow-right" label={`Start ${app.data.profile.minutes} minutes`} onPress={() => router.push({ pathname: '/app/learn', params: { scene: next.scene } })} />
      </Card>
      <Row>
        <Button label="Phrasebook" icon="book" onPress={() => router.push('/app/phrasebook')} />
        <Button label="Places and languages" icon="map" onPress={() => router.push('/app/explore')} />
      </Row>
    </Screen>)
}
