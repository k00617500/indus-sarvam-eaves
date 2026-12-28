import { regionOf } from '../core/voices'
import { findLanguages } from '../core/registry'
import { useState } from 'react'
import { View } from 'react-native'
import { PURPOSES, type Profile } from '../core/data'
import { KNOWN, NATIVE_OF } from '../core/places'
import { familiarCode } from '../content/episodes'
import { LearnPicker } from './LearnPicker'
import { Button, Field, Row, T } from '../design/ui'
import { useApp } from '../state'

const useProfile = () => {
  const app = useApp()
  return [app.data.profile, (patch: Partial<Profile>) => app.update(d => ({ profile: { ...d.profile, ...patch } }))] as const
}
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v])

/** "Ana Cruz" becomes "ana_cruz". */
export const handleFrom = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24)
export function AboutFields() {
  const [p, set] = useProfile()
  return <View style={{ gap: 12 }}>
    <Field label="Name or nickname (optional)" value={p.name} maxLength={40} onChangeText={name => set({ name, ...(p.account || (p.handle && p.handle !== handleFrom(p.name)) ? {} : { handle: handleFrom(name) }) })} />
    <Field label="Public handle, used in Community, Friends and the leaderboard" value={p.handle} maxLength={24} autoCapitalize="none" placeholder="yourname" onChangeText={handle => set({ handle: handle.replace(/[^\p{L}\p{M}\p{N}_]/gu, '') })} />
  </View>
}

export function LanguageFields({backgroundOnly=false}:{backgroundOnly?:boolean}) {
  const [p, set] = useProfile()
  const [q, setQ] = useState('')
  const [limit, setLimit] = useState(0)
  const needle = q.trim().toLowerCase()
  const search=needle?findLanguages(needle).map(l=>l.name).filter(name=>!['Tagalog','Hiligaynon','Cebuano','Ilocano'].includes(name)):[]
  const known = [...new Set([...KNOWN, ...[p.native].filter(Boolean), ...p.also,...search])].filter(k => search.includes(k) || !needle || (needle.startsWith('tag') && k==='Filipino') || k.toLowerCase().includes(needle) || (NATIVE_OF[k] ?? '').toLowerCase().includes(needle))
  const selected = [p.native, ...p.also].filter(Boolean)
  const choose = (k: string) => {
    if(selected.length>=3 && !selected.includes(k))return
    const [native = '', ...also] = toggle(selected, k)
    set({ native, also })
  }
  const shown = needle || limit ? known.slice(0, Math.max(6, limit)) : selected
  return <View style={{ gap: 12 }}>
    <Field label="Nationality" placeholder="e.g. Filipino or Philippines" value={p.nationality ?? ''} maxLength={50} onChangeText={nationality=>set({nationality})}/>
    {p.nationality?.trim() && !regionOf(p.nationality) && p.nationality!=='Prefer not to say' ? <T kind="small">For a regional accent, enter a country name or two-letter country code.</T>:null}
    <Button kind="plain" label="Prefer not to say" onPress={()=>set({nationality:'Prefer not to say'})}/>
    <T kind="heading">I speak · {selected.length} / 3</T>
    {selected.length>1 && <Row>{selected.map(k=><Button key={k} label={k===p.native?k+' · Primary':k} selected={k===p.native} onPress={()=>set({native:k,also:selected.filter(v=>v!==k)})}/>)}</Row>}
    <Button icon="chevron-down" label={selected.join(', ') || 'Select languages you speak'} onPress={() => {setQ('');setLimit(limit ? 0 : 6)}} />
    {limit > 0 && <View style={{gap:8}}>
    <Field label="Search languages you know" value={q} onChangeText={setQ} placeholder="Search by name or script" />
    <Row>{shown.map(k => <Button flag={familiarCode(k)} disabled={selected.length>=3 && !selected.includes(k) || !backgroundOnly && selected.length===1 && selected.includes(k)} key={k} label={k} selected={selected.includes(k)} icon={selected.includes(k) ? 'check' : undefined} onPress={() => { choose(k); setQ('') }} />)}</Row>
    <Row>
      {known.length > shown.length && <Button kind="plain" icon="plus" label={limit || needle ? 'Show more' : 'Browse languages'} onPress={() => setLimit(Math.max(6, shown.length + 6))} />}
      {limit > 0 && <Button kind="plain" label="Close list" onPress={() => setLimit(0)} />}
    </Row>
    </View>}
    {!backgroundOnly && <><T kind="heading">I want to learn</T>
    <LearnPicker compact /></>}
  </View>
}

export function PurposeFields() {
  const [p, set] = useProfile()
  return <Row>{Object.entries(PURPOSES).map(([id, v]) => <Button key={id} label={v.label} selected={p.purposes.includes(id)} onPress={() => set({ purposes: toggle(p.purposes, id) })} />)}</Row>
}

export function PreferenceFields() {
  const [p, set] = useProfile()
  const app = useApp()
  return <View style={{ gap: 12 }}>
    <T kind="label">How much of the language do you have?</T>
    <Row>{(['beginner', 'intermediate', 'advanced'] as const).map(l => <Button key={l} label={l[0]!.toUpperCase() + l.slice(1)} selected={p.level === l} onPress={() => set({ level: l })} />)}</Row>
    <T kind="label">Minutes per practice</T>
    <Row>{[3, 5, 10].map(m => <Button key={m} label={`${m} min`} selected={p.minutes === m} onPress={() => set({ minutes: m })} />)}</Row>
    <T kind="label">Sound effects</T>
    <Row>{[true, false].map(on => <Button key={String(on)} label={on ? 'On' : 'Off'} selected={app.data.sound === on} onPress={() => app.update(() => ({ sound: on }))} />)}</Row>
  </View>
}
