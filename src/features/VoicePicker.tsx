import { nameOf } from '../core/languages'
import { convert } from '../providers/sarvam'
import { castFor } from '../content/cast'
import { familiarCode } from '../content/episodes'
import { PACKS } from '../content/phrases'
import { LANGUAGES, isIndian, type Lang } from '../core/places'
import { regionOf } from '../core/voices'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { GENDERS, groupFor, kindOf, VOICES, voiceName, type Gender } from '../core/voices'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, Field, IconButton, Note, Row, T } from '../design/ui'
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

const PER_PAGE = 5

export function VoicePicker() {
  const app = useApp(), c = useTheme(), { gender, voice } = app.data.profile
  const [group, setGroup] = useState(groupFor(gender))
  const [q, setQ] = useState('')
  const now = usePlayer()
  const [page, setPage] = useState(0)
  const {native,nationality}=app.data.profile
  const code=(familiarCode(native)??'en') as Lang
  const indian=isIndian(code)||(code==='en' && regionOf(nationality)==='IN')
  const catalog=indian?VOICES:{man:['rahul','kabir'],woman:['priya','ishita']}
  const pair=castFor(code==='en' && regionOf(nationality)==='PH'?'tl':code)
  const display=(id:string)=>indian?voiceName(id):pair[kindOf(id)==='man'?1:0]+(id.charCodeAt(0)%2?' · Soft':' · Clear')
  const list = (['man', 'woman'] as const).filter(k => group === 'all' || group === k).flatMap(k => catalog[k].map(id => ({ id, kind: k }))).filter(v => display(v.id).toLowerCase().includes(q.trim().toLowerCase()))
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE)), at = Math.min(page, pages - 1)
  const hear = (id: string) => {
    if (now.track?.title === display(id) && (now.state === 'playing' || now.state === 'paused')) return player.toggle()
    const pack=PACKS[code]
    const sample=[pack?.greet0?.native,pack?.greet1?.native].filter(Boolean).join(' ')
    const track=speechOf(sample || nameOf(code) || code,code,true,id)
    void playTrack({...track,title:display(id),load:async()=>{
      if(sample)return track.load()
      const result=await convert({mode:'Reading',input:JSON.stringify(['Hello, how are you today?']),from:'en',to:code})
      return speechOf(JSON.parse(result.text)[0].spoken,code,true,id).load()
    }})
  }
  return <View style={{ gap: 12 }}>
    <T kind="strong">{native || LANGUAGES[code]}{regionOf(nationality)? " · "+regionOf(nationality):""}</T>
    <Row>{([['man', 'Male voices'], ['woman', 'Female voices'], ['all', 'All voices']] as const).map(([k, label]) => <Button key={k} label={label} selected={group === k} onPress={() => { setGroup(k); setPage(0) }} />)}</Row>
    <Field label="Search voices" value={q} onChangeText={v => { setQ(v); setPage(0) }} />
    <View accessibilityRole="radiogroup" accessibilityLabel="Voices" style={{ borderRadius: 18, borderWidth: 1, borderColor: c.rim, overflow: 'hidden' }}>
      {list.slice(at * PER_PAGE, (at + 1) * PER_PAGE).map(({ id, kind }, i) => { const on = voice === id, playing = now.track?.title === display(id) && now.state === 'playing'
        const radio = <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? c.action : c.muted, backgroundColor: on ? c.action : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Glyph name="check" size={16} color="#111" />}</View>
        return <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderColor: c.rim, backgroundColor: on ? '#22577A66' : c.panel }}>
          <Pressable accessibilityRole="radio" aria-checked={on} accessibilityLabel={`Choose ${display(id)}`} onPress={() => { if (!on && !playing) hear(id); app.update(d => ({ profile: { ...d.profile, voice: on ? undefined : id } })) }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
            {radio}<View style={{ flex: 1 }}><T kind="strong">{display(id)}</T><T kind="small">{kind === 'man' ? 'Male' : 'Female'} voice</T></View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? `Pause ${display(id)}` : `Hear a sample of ${display(id)}`} onPress={() => hear(id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingRight: 8 }}>
            <Glyph color={c.accent} size={22} name={playing ? 'pause' : 'play'} /><T kind="label">{playing ? 'Pause' : 'Hear sample'}</T></Pressable></View> })}
    </View>
    {pages > 1 && <Row style={{ justifyContent: 'center', alignItems: 'center', gap: 16 }}>
      <IconButton icon="chevron-left" label="Previous voices" onPress={() => setPage((at + pages - 1) % pages)} />
      <T kind="label" style={{ fontVariant: ['tabular-nums'] }}>{at + 1} of {pages}</T>
      <IconButton icon="chevron-right" label="Next voices" onPress={() => setPage((at + 1) % pages)} />
    </Row>}
    {!list.length && <Note text="No voice has that name." />}
    <T kind="small">Samples use your primary language. Voice availability varies by language.</T>
  </View>
}
