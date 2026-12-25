import { useState } from 'react'
import { View } from 'react-native'
import { PLACES } from '../core/places'
import { Button, Field, Row, T } from '../design/ui'
import { useApp } from '../state'

export function PlacePicker() {
  const app = useApp()
  const [q, setQ] = useState('')
  const all = Object.keys(PLACES)
  const shown = all.filter(p => p.toLowerCase().includes(q.trim().toLowerCase()))
  const choose = (place: string) => app.update(d => ({ profile: { ...d.profile, place }, heard: [] }))
  return <View style={{ gap: 12 }}>
    <Field label="Search cities and regions" value={q} onChangeText={setQ} placeholder="Manila, Paris, Nairobi…" />
    <T kind="small">Exploring {app.data.profile.place}. Choose a place for a suggested language, or use Worldwide. GPS is optional in Map & posts.</T>
    <Row>{shown.slice(0, q ? 30 : 9).map(place => <Button key={place} label={place} selected={place === app.data.profile.place} onPress={() => choose(place)} />)}</Row>
    {!shown.length && <T kind="small">No suggestion here yet. Choose Worldwide and select a language.</T>}
  </View>
}
