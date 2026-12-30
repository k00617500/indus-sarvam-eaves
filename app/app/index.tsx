import { useRouter, type Href } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { PHRASES, SCENE_IDS, SCENES } from '../../src/content/phrases'
import { LANGUAGES } from '../../src/core/places'
import { Glyph, type Icon } from '../../src/design/Glyph'
import { thin, useTheme } from '../../src/design/theme'
import { Arrow, Button, Card, Glass, Note, Row, Screen, T, useLayout } from '../../src/design/ui'
import { LearnPicker } from '../../src/features/LearnPicker'
import { LearnedLine } from '../../src/features/Learned'
import { StreakCard } from '../../src/features/Streak'
import { Today } from '../../src/features/Today'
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
  const [adding, setAdding] = useState(false)
  const at = picked ?? ORDER.findIndex(p => p.scene === next.scene)
  const phrase = ORDER[at]!, line = app.said(phrase), scene = phrase.scene
  const tried = (id: string) => (['recognise', 'produce'] as const).some(m => (app.data.skills[`${app.lang}:${id}:${m}`]?.tries ?? 0) > 0)
  const inScene = ORDER.filter(p => p.scene === scene)
  const big = wide ? Math.min(84, content * .092) : Math.max(24, Math.min(46, Math.floor((content - 120) / (Math.max(...SCENES[scene].split(' ').map(w => w.length)) * .52))))
  const stat = (value: number, label: string) => <View style={{ flex: 1 }}>
    <Text style={{ fontFamily: thin, fontSize: wide ? 58 : 44, lineHeight: wide ? 64 : 50, letterSpacing: -2, color: c.ink }}>{value}</Text>
    <T kind="small">{label}</T>
  </View>
  const tile = (kind: 'listen' | 'scan', title: string, sub: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={sub} onPress={() => router.push(kind === 'listen' ? '/app/listen' : '/app/scan')} style={{ flex: 1, minWidth: 0 }}>
      <Glass move={kind === 'listen' ? 'trace' : 'brackets'} style={{ flexGrow: 1, padding: wide ? 28 : 18, gap: wide ? 28 : 18, justifyContent: 'space-between' }}>
        <SignalArt scan={kind === 'scan'} width={wide ? 190 : 116} />
        <View>
          <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontFamily: thin, fontSize: wide ? 38 : 28, lineHeight: wide ? 44 : 34, letterSpacing: -1, color: c.ink }}>{title}</Text><Arrow name="arrow-up-right" size={20} color={c.muted} /></Row>
          <T kind="small">{sub}</T>
        </View>
      </Glass>
    </Pressable>)
  const quick: [Icon, string, Href][] = [['mic', 'Record', '/app/listen'], ['camera', 'Scan a sign', '/app/scan'], ['repeat', 'Translate', '/app/translate'], ['book-open', app.dueCount ? `Review ${app.dueCount}` : 'Practice', '/app/learn'],
    ['map-pin', 'Map', '/app/maps'], ['life-buoy', 'New place', '/app/guide'], ['message-square', 'Friends', '/app/friends'], ['edit-3', 'Post', '/app/community']]
  return (
    <Screen width={1080} title={name ? `Hello, ${name}` : 'Hello'}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button icon="globe" label={target ? LANGUAGES[app.lang] : 'Choose a language'} onPress={() => router.push('/app/explore')} />
        <Button icon="bookmark" label="Phrasebook" onPress={() => router.push('/app/phrasebook')} />
      </Row>
      {!!target && <View {...act('hop')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{targets.map(l => <Button key={l} label={LANGUAGES[l]} selected={target === l}
        onPress={() => app.update(d => ({ profile: { ...d.profile, target: l } }))} />)}<Button icon={adding ? 'x' : 'plus'} label={adding ? 'Close' : 'Add a language'} onPress={() => setAdding(!adding)} /></View>}
      {adding && <Card><T kind="heading">What else do you want to learn?</T><LearnPicker /></Card>}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16, marginTop: wide ? 26 : 10 }}>
        <View style={{ flex: 1, gap: 12 }}>
          <Text key={scene} accessibilityRole="header" accessibilityLabel={SCENES[scene]} style={{ fontFamily: thin, fontSize: big, lineHeight: big * 1.06, letterSpacing: -big * .035, color: c.ink }}>
            {SCENES[scene].split(' ').flatMap((w, i) => [i ? ' ' : '', <Text key={i} {...act('develop')}>{w}</Text>])}
          </Text>
          <T color={c.muted}>{picked === undefined ? next.why : `${inScene.filter(p => tried(p.id)).length} of ${inScene.length} phrases tried.`}</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Start ${minutes} minutes of ${SCENES[scene]}`} onPress={() => router.push({ pathname: '/app/learn', params: { scene } })}
          style={({ pressed }) => ({ width: wide ? 92 : 68, height: wide ? 92 : 68, borderRadius: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: c.action, opacity: pressed ? .8 : 1 })}>
          <Glyph name="play" size={wide ? 28 : 22} color="#12160A" />
        </Pressable>
      </View>
      <View style={{ gap: 4 }}>
        <Ribbon count={ORDER.length} at={at} known={ORDER.map(p => tried(p.id))} label={phrase.en} onMove={i => { if (i !== at) setPicked(i) }} />
        <T kind="small">{at + 1} of {ORDER.length}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 92 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="script">{line?.native ?? phrase.en}</T>
          {line && <T color={c.muted}>{line.roman !== line.native ? `${line.roman} · ` : ''}{phrase.en}</T>}
        </View>
        {line && <Button icon="volume-2" label="Hear" onPress={() => void say(line.native, app.lang)} />}
      </View>
      <StreakCard />
      <Today />
      <View accessibilityLabel="Quick actions" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {quick.map(([icon, label, href]) => <Pressable key={href as string} accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push(href)}
          style={({ pressed }) => ({ width: content >= 860 ? '11%' : '22%', flexGrow: 1, minWidth: 0, height: 88, borderRadius: 14, borderWidth: 1, borderColor: c.rim, backgroundColor: c.pane, alignItems: 'center', justifyContent: 'center', gap: 10, opacity: pressed ? .7 : 1 })}>
          <Glyph name={icon} size={22} color={c.accent} /><T kind="label" lines={1} center style={{ fontSize: 13 }}>{label}</T></Pressable>)}
      </View>
      <Note text={error} bad />
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'stretch' }}>
        {tile('listen', 'Listen', 'Understand a conversation')}
        {tile('scan', 'Scan', 'Read a sign or menu')}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, borderTopWidth: 1, borderColor: c.rim, paddingTop: 20 }}>
        {stat(app.dueCount, 'due for review')}{stat(app.introduced, 'phrases tried')}{stat(app.mastered, 'solid')}
      </View>
      <LearnedLine />
    </Screen>)
}
