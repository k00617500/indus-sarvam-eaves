import { useRouter, type Href } from 'expo-router'
import { useMemo } from 'react'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { SCENES } from '../../src/content/phrases'
import { LANGUAGES, NATIVE_NAMES } from '../../src/core/places'
import { Glyph, type Icon } from '../../src/design/Glyph'
import { medium, useTheme } from '../../src/design/theme'
import { Button, Card, Row, Screen, T } from '../../src/design/ui'
import { SignalArt } from '../../src/motion/SignalArt'
import { useApp } from '../../src/state'

export default function Discover() {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const { width } = useWindowDimensions()
  const wide = width >= 700
  const next = useMemo(() => app.recommend(), [app.lang, app.data.attempts])
  const { name, target, targets, minutes } = app.data.profile
  const action = (kind: 'listen' | 'scan', title: string, sub: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={sub}
      onPress={() => router.push(kind === 'listen' ? '/app/listen' : '/app/scan')}
      style={({ pressed }) => ({ flex: 1, minWidth: 0, opacity: pressed ? 0.75 : 1 })}>
      <Card tone={kind === 'listen' ? 'blue' : 'violet'} style={{ flexGrow: 1, gap: 6, borderWidth: 0, borderRadius: 28, padding: wide ? 24 : 14 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Glyph name={kind === 'listen' ? 'mic' : 'camera'} size={24} color={c.ink} />
          <Glyph name="arrow-up-right" color={c.ink} />
        </Row>
        <View style={{ justifyContent: 'center', height: wide ? 166 : 100 }}>
          <SignalArt scan={kind === 'scan'} width={wide ? Math.min(300, (width - (width >= 900 ? 220 : 0)) * .38) : Math.min(220, width * .34)} />
        </View>
        <T kind="heading" style={{ fontFamily: medium, fontSize: wide ? 32 : 24, lineHeight: wide ? 38 : 30, letterSpacing: -0.8 }}>{title}</T>
        <T kind="small" color={c.ink}>{sub}</T>
      </Card>
    </Pressable>)
  const link = (label: string, icon: Icon, href: Href) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push(href)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, flex: wide ? 1 : undefined }}>
      <Glyph name={icon} color={c.accent} />
      <T kind="strong" style={{ flex: 1 }}>{label}</T>
      <Glyph name="chevron-right" size={18} color={c.muted} />
    </Pressable>)
  return (
    <Screen width={1080} eyebrow="Discover" title={name ? `Hello, ${name}` : 'Hello'}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button icon="globe" style={{ paddingHorizontal: wide ? 18 : 10 }} label={target && targets.length === 1 ? (wide && LANGUAGES[app.lang] !== NATIVE_NAMES[app.lang] ? `${LANGUAGES[app.lang]} · ${NATIVE_NAMES[app.lang]}` : LANGUAGES[app.lang]) : wide ? 'Choose a language' : 'Languages'} onPress={() => router.push('/app/explore')} />
        <Button icon="map-pin" style={{ paddingHorizontal: wide ? 18 : 10 }} label="Map & posts" onPress={() => router.push('/app/journal')} />
      </Row>
      {targets.length > 1 && <Row>{targets.map(l => <Button key={l} label={LANGUAGES[l]} selected={target === l}
        onPress={() => app.update(d => ({ profile: { ...d.profile, target: l } }))} />)}</Row>}
      <Row style={{ alignItems: 'stretch', flexWrap: 'nowrap', gap: 14 }}>
        {action('listen', 'Listen', 'Understand a conversation')}
        {action('scan', 'Scan', 'Read a sign or menu')}
      </Row>
      <Card tone="aqua" style={{ borderWidth: 0, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch', padding: wide ? 26 : 20, gap: 18 }}>
        <View style={{ gap: 6, flex: wide ? 1 : undefined }}>
          <T kind="eyebrow">Practise next</T>
          <T kind="heading" style={{ fontFamily: medium }}>{SCENES[next.scene]}</T>
          <T kind="small" color={c.ink}>{next.why}</T>
        </View>
        <Button kind="primary" icon="arrow-right" label={`Start ${minutes} minutes`} onPress={() => router.push({ pathname: '/app/learn', params: { scene: next.scene } })} />
      </Card>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 28 : 0, paddingHorizontal: 6 }}>
        {link('Community', 'message-circle', '/app/community')}
        {link('Phrasebook', 'book', '/app/phrasebook')}
        {link('Places and languages', 'map', '/app/explore')}
      </View>
    </Screen>)
}
