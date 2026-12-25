import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { nameOf } from '../core/languages'
import { canVoice } from '../core/support'
import { AREAS, countryName, HEARD, searchWorld, WORLD } from '../core/world'
import { useTheme } from '../design/theme'
import { Button, Card, Row, T } from '../design/ui'
import { SearchBar } from './SearchBar'

function support(iso: string) {
  const code = HEARD[iso]
  if (!code) return 'Listed only. eaves cannot hear or translate it yet.'
  return canVoice(code) || code === 'en-IN' ? 'Listen, translate and speak' : 'Listen and translate'
}

export function WorldLanguages() {
  const c = useTheme()
  const [query, setQuery] = useState('')
  const [area, setArea] = useState('')
  const [shown, setShown] = useState(12)
  const found = useMemo(() => searchWorld(query, area, shown), [query, area, shown])
  const pick = (a: string) => { setArea(a); setShown(12) }
  return (
    <Card>
      <T kind="eyebrow">World directory</T>
      <T kind="heading">{WORLD.length.toLocaleString('en')} languages</T>
      <T kind="small">Search by country or region offline. With Sarvam, Eaves can listen to and translate {Object.keys(HEARD).length} of them today, and says so beside each one.</T>
      <SearchBar label="Search by language, country or ISO code" value={query} onChange={t => { setQuery(t); setShown(12) }} placeholder="Cebuano, Kenya, tgl…" />
      <Row>
        <Button label="All regions" selected={!area} onPress={() => pick('')} />
        {AREAS.map(a => <Button key={a} label={a} selected={area === a} onPress={() => pick(a)} />)}
      </Row>
      <T kind="small">{found.total.toLocaleString('en')} match{found.total === 1 ? '' : 'es'}</T>
      {found.rows.map(l => {
        const code = HEARD[l.iso]
        return <View key={l.iso} style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: c.line, gap: 2 }}>
          <T kind="strong">{(code && nameOf(code)) || l.name}</T>
          <T kind="small">{[l.area.replaceAll(';', ', '), l.countries.slice(0, 4).map(countryName).join(', ') + (l.countries.length > 4 ? ` +${l.countries.length - 4}` : ''), l.iso].filter(Boolean).join(' · ')}</T>
          <T kind="small" color={code ? c.accent : c.muted}>{support(l.iso)}</T>
        </View>
      })}
      {found.total > found.rows.length && <Button label="Show more" onPress={() => setShown(shown + 40)} />}
      <T kind="small">Language list: Glottolog, CC BY 4.0.</T>
    </Card>)
}
