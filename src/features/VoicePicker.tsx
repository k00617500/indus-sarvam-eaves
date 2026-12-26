import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { GENDERS, groupFor, kindOf, VOICES, sampleLine, voiceName, type Gender } from '../core/voices'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, Field, IconButton, Note, Row, T } from '../design/ui'
import { sampleOf } from '../platform/voiceSample'
import { useApp } from '../state'
import { player, playTrack, usePlayer } from './tracks'
import { speechOf } from './useSay'

export function GenderFields() {
  const app = useApp(), { gender, voice } = app.data.profile
  // A voice from the other list would be hidden on the next screen, so it is cleared.
  const pick = (g: Gender) => app.update(d => ({ profile: { ...d.profile, gender: g, voice: groupFor(g) === 'all' || kindOf(voice) === g ? voice : undefined } }))
  return <View style={{ gap: 10 }}>{(Object.keys(GENDERS) as Gender[]).map(g => <Button key={g} label={GENDERS[g]} selected={gender === g} icon={gender === g ? 'check' : undefined} onPress={() => pick(g)} style={{ minHeight: 58 }} />)}
    <T kind="small">This stays on this device. It only sorts the voices on the next screen.</T></View>
}

/** Two colours for each voice, so every one has its own soft gradient. */
const BLENDS = [['#7F7FD5', '#91EAE4'], ['#F857A6', '#FF8A5B'], ['#11998E', '#38EF7D'], ['#4776E6', '#8E54E9'], ['#F7971E', '#FFD200'], ['#EC6F66', '#A77BF3'], ['#00B4DB', '#5B7CFA'], ['#FF5F6D', '#FFC371']] as const
function Badge({ name, on }: { name: string; on: boolean }) {
  const [from, to] = BLENDS[[...name].reduce((n, x) => n + x.charCodeAt(0), 0) % BLENDS.length]!
  return <View style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={46} height={46} style={{ position: 'absolute' }}><Defs><LinearGradient id={'voice-' + name} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={from} /><Stop offset="1" stopColor={to} /></LinearGradient></Defs>
      <Rect width={46} height={46} fill={`url(#voice-${name})`} /></Svg>
    <Glyph name={on ? 'pause' : 'play'} size={18} color="#0F1014" /></View>
}
const PER_PAGE = 5

export function VoicePicker() {
  const app = useApp(), c = useTheme(), { gender, voice } = app.data.profile
  const [group, setGroup] = useState(groupFor(gender))
  const [q, setQ] = useState('')
  const now = usePlayer()
  const [page, setPage] = useState(0)
  const list = (['man', 'woman'] as const).filter(k => group === 'all' || group === k).flatMap(k => VOICES[k].map(id => ({ id, kind: k }))).filter(v => v.id.includes(q.trim().toLowerCase()))
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE)), at = Math.min(page, pages - 1)
  const hear = (id: string) => {
    if (now.track?.title === voiceName(id) && (now.state === 'playing' || now.state === 'paused')) return player.toggle()
    const live = speechOf(sampleLine(id), 'en-IN', true, id)
    // Samples come with the app, so they play at once and use no calls. Sarvam is asked only if one is missing.
    void playTrack({ ...live, title: voiceName(id), load: async () => { const uri = await sampleOf(id); return uri ? { sound: { uri }, note: 'Sample, AI voice by Sarvam' } : live.load() } })
  }
  return <View style={{ gap: 12 }}>
    <Row>{([['man', 'Male voices'], ['woman', 'Female voices'], ['all', 'All voices']] as const).map(([k, label]) => <Button key={k} label={label} selected={group === k} onPress={() => { setGroup(k); setPage(0) }} />)}</Row>
    <Field label="Search voices" value={q} onChangeText={v => { setQ(v); setPage(0) }} />
    <View accessibilityRole="radiogroup" accessibilityLabel="Voices" style={{ borderRadius: 18, borderWidth: 1, borderColor: c.rim, overflow: 'hidden' }}>
      {list.slice(at * PER_PAGE, (at + 1) * PER_PAGE).map(({ id, kind }, i) => { const on = voice === id, playing = now.track?.title === voiceName(id) && now.state === 'playing'
        const radio = <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? c.action : c.muted, backgroundColor: on ? c.action : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Glyph name="check" size={16} color="#111" />}</View>
        return <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderColor: c.rim, backgroundColor: on ? '#22577A66' : c.panel }}>
          <Pressable accessibilityRole="radio" aria-checked={on} accessibilityLabel={`Choose ${voiceName(id)}`} onPress={() => { if (!on && !playing) hear(id); app.update(d => ({ profile: { ...d.profile, voice: on ? undefined : id } })) }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
            {radio}<View style={{ flex: 1 }}><T kind="strong">{voiceName(id)}</T><T kind="small">{kind === 'man' ? 'Male' : 'Female'} voice</T></View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? `Pause ${voiceName(id)}` : `Hear a sample of ${voiceName(id)}`} onPress={() => hear(id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingRight: 8 }}>
            <Badge name={id} on={playing} /><T kind="label">{playing ? 'Pause' : 'Hear sample'}</T></Pressable></View> })}
    </View>
    {pages > 1 && <Row style={{ justifyContent: 'center', alignItems: 'center', gap: 16 }}>
      <IconButton icon="chevron-left" label="Previous voices" onPress={() => setPage((at + pages - 1) % pages)} />
      <T kind="label" style={{ fontVariant: ['tabular-nums'] }}>{at + 1} of {pages}</T>
      <IconButton icon="chevron-right" label="Next voices" onPress={() => setPage((at + 1) % pages)} />
    </Row>}
    {!list.length && <Note text="No voice has that name." />}
    <T kind="small">Voices by Sarvam. They read Indian languages and English. Other languages use a voice on your device.</T>
  </View>
}
