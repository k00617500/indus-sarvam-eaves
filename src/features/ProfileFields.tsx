import { useState } from 'react'
import { View } from 'react-native'
import { PURPOSES, type Profile } from '../core/data'
import { KNOWN, NATIVE_OF } from '../core/places'
import { searchWorld } from '../core/world'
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
  const [limit, setLimit] = useState(0)
  const needle = q.trim().toLowerCase()
  const known = [...new Set([...KNOWN, ...[p.native].filter(Boolean), ...p.also, ...(needle ? searchWorld(needle, '', 30).rows.map(l => l.name) : [])])].filter(k => !needle || k.toLowerCase().includes(needle) || (NATIVE_OF[k] ?? '').toLowerCase().includes(needle))
  const selected = [p.native, ...p.also].filter(Boolean)
  const choose = (k: string) => {
    const [native = '', ...also] = toggle(selected, k)
    set({ native, also })
  }
  const shown = needle || limit ? known.slice(0, Math.max(6, limit)) : selected
  return <View style={{ gap: 12 }}>
    <T kind="heading">I know</T>
    <Field label="Search languages you know" value={q} onChangeText={setQ} placeholder="Search by name or script" />
    <Row>{shown.map(k => <Button key={k} label={k} selected={selected.includes(k)} icon={selected.includes(k) ? 'check' : undefined} onPress={() => { choose(k); setQ(''); setLimit(0) }} />)}</Row>
    <Row>
      {known.length > shown.length && <Button kind="plain" icon="plus" label={limit || needle ? 'Show more' : 'Browse languages'} onPress={() => setLimit(Math.max(6, shown.length + 6))} />}
      {limit > 0 && <Button kind="plain" label="Close list" onPress={() => setLimit(0)} />}
    </Row>
    <T kind="heading">I want to learn</T>
    <LearnPicker compact />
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
    <T kind="label">Sound effects</T>
    <Row>{[true, false].map(on => <Button key={String(on)} label={on ? 'On' : 'Off'} selected={app.data.sound === on} onPress={() => app.update(() => ({ sound: on }))} />)}</Row>
  </View>
}
