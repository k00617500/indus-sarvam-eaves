import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { adopt } from '../core/adopt'
import { CITIES, findCities } from '../core/cities'
import { nameOf } from '../core/languages'
import { useTheme } from '../design/theme'
import { Glyph } from '../design/Glyph'
import { Button, T } from '../design/ui'
import { useApp } from '../state'
import { SearchBar } from './SearchBar'

const FIRST = ['Manila', 'Delhi', 'Tokyo', 'Paris', 'Mexico City', 'Nairobi']
/** Any large city in the world. It only suggests a language. */
export function PlacePicker() {
  const app = useApp(), c = useTheme(), { place } = app.data.profile
  const [q, setQ] = useState(''), [more, setMore] = useState(6)
  const list = q.trim() ? findCities(q, more + 1) : FIRST.map(n => CITIES.find(x => x.city === n)!).filter(Boolean)
  const row = (name: string, sub: string, value: string, lang?: string) => { const on = value === place
    return <Pressable key={value} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: on }} onPress={() => { if (lang) adopt(lang); app.update(d => ({ profile: { ...d.profile, place: value }, heard: [] })) }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 22, backgroundColor: on ? c.tint : c.pane }}>
      <View style={{ flex: 1 }}><T kind="strong">{name}</T>{!!sub && <T kind="small">{sub}</T>}</View><Glyph name={on ? 'check-circle' : 'circle'} size={20} color={on ? c.accent : c.muted} /></Pressable> }
  return <View style={{ gap: 10 }}>
    <SearchBar label="Search cities and countries" value={q} onChange={t => { setQ(t); setMore(6) }} placeholder={`${CITIES.length.toLocaleString('en')} cities and countries`} />
    {!q && place !== 'Worldwide' && row(place, 'Chosen now', place)}
    {!q && row('Worldwide', 'No place in particular', 'Worldwide')}
    {list.slice(0, more).filter(x => q || `${x.city}, ${x.country}` !== place).map(x => row(x.city, `${x.country} · ${nameOf(x.lang)}`, `${x.city}, ${x.country}`, x.lang))}
    {list.length > more && <Button kind="plain" icon="plus" label="More cities" onPress={() => setMore(more + 12)} style={{ alignSelf: 'flex-start' }} />}
    {!!q && !list.length && <T kind="small">No large city matches that. Try the country.</T>}
  </View>
}
