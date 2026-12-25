import { useState } from 'react'
import { View } from 'react-native'
import * as Location from 'expo-location'
import { nearest } from '../core/learn'
import { PLACES, SPOTS } from '../core/places'
import { Button, Field, Note, Row } from '../design/ui'
import { useApp } from '../state'

export function PlacePicker() {
  const app = useApp()
  const [q, setQ] = useState('')
  const [note, setNote] = useState('')
  const all = Object.keys(PLACES)
  const shown = q ? all.filter(p => p.toLowerCase().includes(q.toLowerCase())) : all
  const choose = (place: string) => app.update(d => ({ profile: { ...d.profile, place }, heard: [] }))
  async function locate() {
    setNote('Finding the nearest city…')
    try {
      if (!(await Location.requestForegroundPermissionsAsync()).granted) return setNote('Location was not allowed. Pick from the list instead.')
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low })
      const { spot, km } = nearest(SPOTS, coords.latitude, coords.longitude)
      if (km > 600) return setNote('You seem to be far from the listed cities. Pick one yourself.')
      choose(spot.place); setNote(`Set to ${spot.place}. Your coordinates were not kept.`)
    } catch { setNote('Could not find your location. Pick from the list.') }
  }
  return <View style={{ gap: 12 }}>
    <Button label="Use my location" icon="map-pin" onPress={locate} />
    <Note text={note} />
    <Field label="Search places in India" value={q} onChangeText={setQ} placeholder="Chennai, Kerala…" />
    <Row>{shown.map(p => <Button key={p} label={p} selected={p === app.data.profile.place} onPress={() => choose(p)} />)}</Row>
  </View>
}
