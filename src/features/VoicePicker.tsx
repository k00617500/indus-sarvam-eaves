import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { GENDERS, groupFor, kindOf, VOICES, sampleLine, voiceName, type Gender } from '../core/voices'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, Field, Note, Row, T } from '../design/ui'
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

const COLORS = ['#38A3A5', '#57CC99', '#4F7CC4', '#C98A2B', '#C4574E', '#7A6BC9', '#4E8A3E', '#C46A9A']
/** A small woven badge in the voice's own color, with the play sign on it. */
function Badge({ name, on }: { name: string; on: boolean }) {
  const color = COLORS[[...name].reduce((n, x) => n + x.charCodeAt(0), 0) % COLORS.length]!
  return <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
    {[[46, 26], [26, 46], [37, 37]].map(([width, height]) => <View key={width} style={{ position: 'absolute', width, height, backgroundColor: color, borderRadius: 3 }} />)}
    <View style={{ zIndex: 1 }}><Glyph name={on ? 'pause' : 'play'} size={18} color="#fff" /></View></View>
}

export function VoicePicker() {
  const app = useApp(), c = useTheme(), { gender, voice } = app.data.profile
  const [group, setGroup] = useState(groupFor(gender))
  const [q, setQ] = useState('')
  const now = usePlayer()
  const list = (['man', 'woman'] as const).filter(k => group === 'all' || group === k).flatMap(k => VOICES[k].map(id => ({ id, kind: k }))).filter(v => v.id.includes(q.trim().toLowerCase()))
  const hear = (id: string) => {
    if (now.track?.title === voiceName(id) && (now.state === 'playing' || now.state === 'paused')) return player.toggle()
    const live = speechOf(sampleLine(id), 'en-IN', true, id)
    // Samples come with the app, so they play at once and use no calls. Sarvam is asked only if one is missing.
    void playTrack({ ...live, title: voiceName(id), load: async () => { const uri = await sampleOf(id); return uri ? { sound: { uri }, note: 'Sample, AI voice by Sarvam' } : live.load() } })
  }
  return <View style={{ gap: 12 }}>
    <Row>{([['man', 'Male voices'], ['woman', 'Female voices'], ['all', 'All voices']] as const).map(([k, label]) => <Button key={k} label={label} selected={group === k} onPress={() => setGroup(k)} />)}</Row>
    <Field label="Search voices" value={q} onChangeText={setQ} />
    <View accessibilityRole="radiogroup" accessibilityLabel="Voices" style={{ borderRadius: 18, borderWidth: 1, borderColor: c.rim, overflow: 'hidden' }}>
      {list.map(({ id, kind }, i) => { const on = voice === id, playing = now.track?.title === voiceName(id) && now.state === 'playing'
        const radio = <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? c.action : c.muted, backgroundColor: on ? c.action : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Glyph name="check" size={16} color="#111" />}</View>
        return <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderColor: c.rim, backgroundColor: on ? '#22577A66' : c.panel }}>
          <Pressable accessibilityRole="radio" aria-checked={on} accessibilityLabel={`Choose ${voiceName(id)}`} onPress={() => { if (!on && !playing) hear(id); app.update(d => ({ profile: { ...d.profile, voice: on ? undefined : id } })) }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
            {radio}<View style={{ flex: 1 }}><T kind="strong">{voiceName(id)}</T><T kind="small">{kind === 'man' ? 'Male' : 'Female'} voice</T></View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? `Pause ${voiceName(id)}` : `Hear a sample of ${voiceName(id)}`} onPress={() => hear(id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingRight: 8 }}>
            <Badge name={id} on={playing} /><T kind="label">{playing ? 'Pause' : 'Hear sample'}</T></Pressable></View> })}
    </View>
    {!list.length && <Note text="No voice has that name." />}
    <T kind="small">Voices by Sarvam. They read Indian languages and English. Other languages use a voice on your device.</T>
  </View>
}
