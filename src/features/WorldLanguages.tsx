import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { adopt, isSigned } from '../core/adopt'
import { heardBySarvam } from '../core/identify'
import { nameOf } from '../core/languages'
import { codeFor } from '../core/registry'
import { AREAS, countryName, searchWorld, WORLD } from '../core/world'
import { useTheme } from '../design/theme'
import { Button, Card, Chips, Row, T, useLayout } from '../design/ui'
import { useApp } from '../state'
import { SearchBar } from './SearchBar'

/** Every language in the world list. Each one can be learned and translated; signed ones are practised with hands. */
export function WorldLanguages() {
  const c = useTheme(), app = useApp(), router = useRouter(), { two } = useLayout()
  const [query, setQuery] = useState(''), [area, setArea] = useState(''), [shown, setShown] = useState(12)
  const found = useMemo(() => searchWorld(query, area, shown), [query, area, shown])
  const pick = (a: string) => { setArea(a); setShown(12) }
  const learn = (code: string) => { if (!adopt(code)) return; app.update(d => ({ profile: { ...d.profile, target: code, targets: [...new Set([code, ...d.profile.targets])] } })); router.push('/app/learn') }
  return (
    <Card>
      <T kind="heading">{WORLD.length.toLocaleString('en')} languages, all open</T>
      <T kind="small">Pick one to get a lesson or translate into it. Sarvam leads for India. Gemini steps in for the rest, and you can fix any line it gets wrong. The rarer the language, the rougher its first draft.</T>
      <SearchBar label="Search by language, country or code" value={query} onChange={t => { setQuery(t); setShown(12) }} placeholder="Cebuano, Kenya, Zulu…" />
      <Chips>{['', ...AREAS].map(a => <Button key={a} label={a || 'Everywhere'} selected={area === a} onPress={() => pick(a)} style={{ borderRadius: 22 }} />)}</Chips>
      <T kind="small">{found.total.toLocaleString('en')} match{found.total === 1 ? '' : 'es'}</T>
      <View>{found.rows.map(l => {
        const code = codeFor(l.iso), signed = isSigned(l.name), name = signed ? l.name : nameOf(code) ?? l.name
        return <View key={l.iso} style={{ paddingVertical: 14, borderTopWidth: 1, borderColor: c.line, gap: 10, flexDirection: two ? 'row' : 'column', alignItems: two ? 'center' : 'stretch' }}>
          <View style={{ flex: two ? 1 : undefined, minWidth: 0, gap: 2 }}>
            <T kind="strong">{name}</T>
            <T kind="small">{l.countries.slice(0, 4).map(countryName).join(', ') + (l.countries.length > 4 ? ` +${l.countries.length - 4}` : '') || l.area.replaceAll(';', ', ')}{!signed && heardBySarvam(code) ? ' · Sarvam' : ''}</T>
          </View>
          <Row>{signed ? <Button icon="thumbs-up" label="Practice hand signs" onPress={() => router.push('/app/signs')} /> : <>
            {code !== 'en' && <Button icon="book-open" label="Learn" onPress={() => learn(code)} style={{ borderRadius: 22 }} />}
            <Button icon="repeat" label="Translate" onPress={() => router.push({ pathname: '/app/translate', params: { to: code } })} style={{ borderRadius: 22 }} />
          </>}</Row>
        </View>
      })}</View>
      {found.total > found.rows.length && <Button label="Show more" onPress={() => setShown(shown + 40)} style={{ alignSelf: 'center', borderRadius: 22 }} />}
      <T kind="small">Hand signs in Eaves are American Sign Language. Language list: Glottolog, CC BY 4.0.</T>
    </Card>)
}
