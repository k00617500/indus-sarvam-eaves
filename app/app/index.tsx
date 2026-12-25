import { useRouter, type Href } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native'
import { PHRASES, SCENE_IDS, SCENES } from '../../src/content/phrases'
import { LANGUAGES, NATIVE_NAMES } from '../../src/core/places'
import { Glyph, type Icon } from '../../src/design/Glyph'
import { medium, useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Row, Screen, T } from '../../src/design/ui'
import { SignalArt } from '../../src/motion/SignalArt'
import { Turn } from '../../src/motion/Turn'
import { play } from '../../src/platform/sound'
import { useApp } from '../../src/state'

export default function Discover() {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const { width } = useWindowDimensions()
  const wide = width >= 700
  const next = useMemo(() => app.recommend(), [app.lang, app.data.attempts])
  const { name, target, targets, minutes } = app.data.profile
  const [turned, setTurned] = useState(false)
  const packed = PHRASES.filter(p => app.said(p))
  const today = packed[Math.floor(Date.now() / 86_400_000) % Math.max(1, packed.length)]
  const line = today && app.said(today)
  const scenes = SCENE_IDS.map(id => {
    const list = PHRASES.filter(p => p.scene === id)
    const best = (p: string) => Math.max(...(['recognise', 'produce'] as const).map(m => app.data.skills[`${app.lang}:${p}:${m}`]?.p ?? 0))
    return { id, tried: list.filter(p => best(p.id) > 0).length, total: list.length, value: list.reduce((a, p) => a + best(p.id), 0) / list.length }
  })
  const practise = (scene: string) => router.push({ pathname: '/app/learn', params: { scene } })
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
    <Screen width={1080} title={name ? `Hello, ${name}` : 'Hello'} lead={app.introduced ? `${LANGUAGES[app.lang]} · ${app.dueCount} due for review · ${app.streak} day streak` : `Start with your first ${LANGUAGES[app.lang]} phrase.`}>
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
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 14 }}>
        <Card tone="aqua" style={{ flex: wide ? 1 : undefined, padding: wide ? 26 : 20, gap: 14, justifyContent: 'space-between' }}>
          <T kind="small" color={c.ink}>Practise next</T>
          <View style={{ gap: 6 }}>
            <T kind="heading">{SCENES[next.scene]}</T>
            <T kind="small" color={c.ink}>{next.why}</T>
          </View>
          <Button kind="primary" icon="arrow-right" label={`Start ${minutes} minutes`} onPress={() => practise(next.scene)} />
        </Card>
        {today && line && <Pressable accessibilityRole="button" accessibilityHint="Turns the phrase over" onPress={() => { play('flip'); setTurned(!turned) }} style={{ flex: wide ? 1 : undefined }}>
          <Turn flipped={turned}><Card tone="rose" style={{ minHeight: 210, padding: wide ? 26 : 20, justifyContent: 'space-between' }}>
            <T kind="small" color={c.ink}>Phrase of the day</T>
            <View style={{ gap: 4 }}>
              <T kind={turned ? 'heading' : 'script'}>{turned ? today.en : line.native}</T>
              {!turned && line.roman !== line.native && <T kind="small" color={c.ink}>{line.roman}</T>}
            </View>
            <T kind="small" color={c.ink}>{turned ? 'Tap to see it again' : 'Tap for the meaning'}</T>
          </Card></Turn>
        </Pressable>}
      </View>
      <T kind="heading">Scenes</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={214} decelerationRate="fast" contentContainerStyle={{ gap: 14 }}>
        {scenes.map(x => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${SCENES[x.id]}, ${x.tried} of ${x.total} tried`} onPress={() => practise(x.id)} style={({ pressed }) => ({ width: 200, opacity: pressed ? .7 : 1 })}>
          <Card style={{ height: 148, padding: 18, justifyContent: 'space-between' }}>
            <T kind="strong">{SCENES[x.id]}</T>
            <View style={{ gap: 8 }}><T kind="small">{x.tried} of {x.total} tried</T><Bar value={x.value} label={`${SCENES[x.id]}, estimate`} /></View>
          </Card>
        </Pressable>)}
      </ScrollView>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 28 : 0, paddingHorizontal: 6 }}>
        {link('Community', 'message-circle', '/app/community')}
        {link('Phrasebook', 'book', '/app/phrasebook')}
        {link('Places and languages', 'map', '/app/explore')}
      </View>
    </Screen>)
}
