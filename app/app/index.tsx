import { useRouter, type Href } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { PHRASES, SCENE_IDS, SCENES } from '../../src/content/phrases'
import { LANGUAGES } from '../../src/core/places'
import { Glyph } from '../../src/design/Glyph'
import { thin, useTheme } from '../../src/design/theme'
import { Arrow, Button, Glass, Note, Row, Screen, T, useLayout } from '../../src/design/ui'
import { useSay } from '../../src/features/useSay'
import { act } from '../../src/motion/fx'
import { Ribbon } from '../../src/motion/Ribbon'
import { SignalArt } from '../../src/motion/SignalArt'
import { useApp } from '../../src/state'

const ORDER = SCENE_IDS.flatMap(s => PHRASES.filter(p => p.scene === s))

export default function Discover() {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const { content, two: wide } = useLayout()
  const { say, error } = useSay()
  const next = useMemo(() => app.recommend(), [app.lang, app.data.attempts])
  const { name, target, targets, minutes } = app.data.profile
  /** Nothing picked yet means the lesson eaves suggests. */
  const [picked, setPicked] = useState<number>()
  const at = picked ?? ORDER.findIndex(p => p.scene === next.scene)
  const phrase = ORDER[at]!, line = app.said(phrase), scene = phrase.scene
  const tried = (id: string) => (['recognise', 'produce'] as const).some(m => (app.data.skills[`${app.lang}:${id}:${m}`]?.tries ?? 0) > 0)
  const inScene = ORDER.filter(p => p.scene === scene)
  const big = wide ? Math.min(84, content * .092) : 46
  const stat = (value: number, label: string) => <View style={{ flex: 1 }}>
    <Text style={{ fontFamily: thin, fontSize: wide ? 58 : 44, lineHeight: wide ? 64 : 50, letterSpacing: -2, color: c.ink }}>{value}</Text>
    <T kind="small">{label}</T>
  </View>
  const tile = (kind: 'listen' | 'scan', title: string, sub: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={sub} onPress={() => router.push(kind === 'listen' ? '/app/listen' : '/app/scan')} style={{ flex: 1, minWidth: 0 }}>
      <Glass move={kind === 'listen' ? 'trace' : 'brackets'} style={{ flexGrow: 1, padding: wide ? 24 : 16, gap: wide ? 18 : 12, justifyContent: 'space-between' }}>
        <Row style={{ justifyContent: 'space-between' }}><Glyph name={kind === 'listen' ? 'mic' : 'camera'} color={c.ink} /><Arrow name="arrow-up-right" size={22} color={c.ink} /></Row>
        <SignalArt scan={kind === 'scan'} width={wide ? Math.min(240, content * .3) : 120} />
        <View><Text style={{ fontFamily: thin, fontSize: wide ? 38 : 28, lineHeight: wide ? 44 : 34, letterSpacing: -1, color: c.ink }}>{title}</Text><T kind="small">{sub}</T></View>
      </Glass>
    </Pressable>)
  const link = (label: string, href: Href) => <Button kind="plain" label={label} onPress={() => router.push(href)} />
  return (
    <Screen width={1080} title={name ? `Hello, ${name}` : 'Hello'}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button icon="globe" label={target ? LANGUAGES[app.lang] : 'Choose a language'} onPress={() => router.push('/app/explore')} />
        <Button icon="map-pin" label="Map & posts" onPress={() => router.push('/app/journal')} />
      </Row>
      {targets.length > 1 && <View {...act('hop')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{targets.map(l => <Button key={l} label={LANGUAGES[l]} selected={target === l}
        onPress={() => app.update(d => ({ profile: { ...d.profile, target: l } }))} />)}</View>}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16, marginTop: wide ? 26 : 10 }}>
        <View style={{ flex: 1, gap: 12 }}>
          <Text key={scene} accessibilityRole="header" accessibilityLabel={SCENES[scene]} style={{ fontFamily: thin, fontSize: big, lineHeight: big * 1.06, letterSpacing: -big * .035, color: c.ink }}>
            {SCENES[scene].split(' ').flatMap((w, i) => [i ? ' ' : '', <Text key={i} {...act('develop')}>{w}</Text>])}
          </Text>
          <T color={c.muted}>{picked === undefined ? next.why : `${inScene.filter(p => tried(p.id)).length} of ${inScene.length} phrases tried.`}</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Start ${minutes} minutes of ${SCENES[scene]}`} onPress={() => router.push({ pathname: '/app/learn', params: { scene } })}
          style={({ pressed }) => ({ width: wide ? 92 : 68, height: wide ? 92 : 68, borderRadius: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: '#3F8F72', borderWidth: 1, borderColor: '#B9F0D8', opacity: pressed ? .8 : 1,
            boxShadow: [{ inset: true, offsetX: 0, offsetY: 0, blurRadius: 18, spreadDistance: 0, color: '#A5E8CB99' }] })}>
          <Glyph name="play" size={wide ? 30 : 24} color="#FFFFFF" />
        </Pressable>
      </View>
      <View style={{ gap: 4 }}>
        <Ribbon count={ORDER.length} at={at} known={ORDER.map(p => tried(p.id))} label={phrase.en} onMove={i => { if (i !== at) setPicked(i) }} />
        <Row style={{ justifyContent: 'space-between' }}><T kind="small">Drag to browse phrases</T><T kind="small">{at + 1} of {ORDER.length}</T></Row>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 92 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="script">{line?.native ?? phrase.en}</T>
          {line && <T color={c.muted}>{line.roman !== line.native ? `${line.roman} · ` : ''}{phrase.en}</T>}
        </View>
        {line && <Button icon="volume-2" label="Hear" onPress={() => void say(line.native, app.lang)} />}
      </View>
      <Note text={error} bad />
      <View style={{ flexDirection: 'row', gap: 16, borderTopWidth: 1, borderColor: c.rim, paddingTop: 20 }}>
        {stat(app.dueCount, 'due for review')}{stat(app.introduced, 'phrases tried')}{stat(app.streak, 'day streak')}
      </View>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'stretch' }}>
        {tile('listen', 'Listen', 'Understand a conversation')}
        {tile('scan', 'Scan', 'Read a sign or menu')}
      </View>
      <Row style={{ justifyContent: wide ? 'flex-start' : 'center' }}>{link('Community', '/app/community')}{link('Phrasebook', '/app/phrasebook')}{link('Places and languages', '/app/explore')}</Row>
    </Screen>)
}
