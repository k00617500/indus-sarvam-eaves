import { useState } from 'react'
import { View } from 'react-native'
import { PURPOSES, type Profile } from '../core/data'
import { KNOWN, NATIVE_OF } from '../core/places'
import { LearnPicker } from './LearnPicker'
import { Button, Field, Row, T } from '../design/ui'
import { useApp } from '../state'

const useProfile = () => {
  const app = useApp()
  return [app.data.profile, (patch: Partial<Profile>) => app.update(d => ({ profile: { ...d.profile, ...patch } }))] as const
}
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v])

export function AboutFields() {
  const [p, set] = useProfile()
  return <View style={{ gap: 12 }}>
    <Field label="Name or nickname (optional)" value={p.name} maxLength={40} onChangeText={name => set({ name })} />
    <Field label="Display name (optional, stays on this device)" value={p.handle} maxLength={30} autoCapitalize="none" onChangeText={handle => set({ handle })} />
  </View>
}

export function LanguageFields() {
  const [p, set] = useProfile()
  const [q, setQ] = useState('')
  const [all, setAll] = useState(false)
  const needle = q.trim().toLowerCase()
  const same = (saved: string) => KNOWN.find(k => k === saved || NATIVE_OF[k] === saved) ?? saved
  const first = same(p.native), also = p.also.map(same)
  const known = KNOWN.filter(k => !needle || k.toLowerCase().includes(needle) || (NATIVE_OF[k] ?? '').toLowerCase().includes(needle))
  const shown = (list: string[], mine: string[]) => (needle || all ? list : [...new Set([...list.slice(0, 10), ...list.filter(k => mine.includes(k))])])
  return <View style={{ gap: 12 }}>
    <Field label="Search languages you know" value={q} onChangeText={setQ} placeholder="Filipino, Hiligaynon, 中文…" />
    <Row><Button kind="plain" icon={all ? 'chevron-up' : 'chevron-down'} label={all ? 'Show fewer choices' : `Show all ${KNOWN.length} choices`} onPress={() => setAll(!all)} /></Row>
    <T kind="label">Your first language</T>
    <Row>{shown(known, [first]).map(k => <Button key={k} label={k} selected={first === k} onPress={() => set({ native: k })} />)}</Row>
    <T kind="label">Also understand</T>
    <Row>{shown(known.filter(k => k !== first), also).map(k => <Button key={k} label={k} selected={also.includes(k)} onPress={() => set({ also: toggle(also, k) })} />)}</Row>
    <T kind="label">Want to learn</T>
    <LearnPicker value={p.target} auto="Suggest from my location" onPick={target => set({ target })} />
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
    <T kind="label">Appearance</T>
    <Row>{(['system', 'light', 'dark'] as const).map(t => <Button key={t} label={t[0]!.toUpperCase() + t.slice(1)} selected={app.data.theme === t} onPress={() => app.update(() => ({ theme: t }))} />)}</Row>
  </View>
}
