import { useEffect, useState } from 'react'
import { Linking, View } from 'react-native'
import { useRouter } from 'expo-router'
import { COUNTRIES, countryAt, middleOf, pinLabel, type Point } from '../../src/core/map'
import { LANGUAGES, NATIVE_NAMES, type Lang } from '../../src/core/places'
import { preparePost, readPost, type Post } from '../../src/core/posts'
import { countryName, WORLD } from '../../src/core/world'
import { useTheme } from '../../src/design/theme'
import { Button, Card, IconButton, Note, Row, Screen, T, useLayout } from '../../src/design/ui'
import { Hold, Sheet, type Act } from '../../src/features/Hold'
import { PinMap, type MapPlace } from '../../src/features/PinMap'
import { SearchBar } from '../../src/features/SearchBar'
import { say } from '../../src/features/useSay'
import { PINS } from '../../src/motion/pins'
import { loadPosts, savePosts } from '../../src/platform/storage'
import { useApp } from '../../src/state'

interface Chosen extends Point { title: string; lang?: Lang; hello?: string; saved?: number }
/** The atlas shortens some names that the language list spells out. */
const FULL: Record<string, string> = { 'United States of America': 'United States', Turkey: 'Türkiye', 'Dem. Rep. Congo': 'Congo - Kinshasa', Congo: 'Congo - Brazzaville', Myanmar: 'Myanmar (Burma)', 'Bosnia and Herz.': 'Bosnia & Herzegovina', Macedonia: 'North Macedonia', 'S. Sudan': 'South Sudan', 'Dominican Rep.': 'Dominican Republic', 'Central African Rep.': 'Central African Republic', eSwatini: 'Eswatini' }
const spokenIn = (country: string) => WORLD.filter(l => l.countries.some(c => countryName(c) === (FULL[country] ?? country))).length

export default function Maps() {
  const router = useRouter()
  const app = useApp()
  const c = useTheme()
  const { content } = useLayout()
  const [chosen, setChosen] = useState<Chosen>()
  const [focus, setFocus] = useState<Point & { zoom?: number }>()
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<Post[]>([])
  const [held, setHeld] = useState<MapPlace>()
  const [note, setNote] = useState('')
  useEffect(() => { void loadPosts().then(raw => setRows((JSON.parse(raw || '[]') as unknown[]).map(readPost).filter((p): p is Post => !!p))).catch(() => setNote('Your pinned posts could not be loaded.')) }, [])
  const saved = rows.filter(p => p.pin)
  const move = (to: Chosen, zoom = 12) => { setChosen(to); setFocus({ lat: to.lat, lon: to.lon, zoom }); setQuery('') }
  const cities: Chosen[] = PINS.map(p => ({ lat: p.lat, lon: p.lon, title: `${p.city}, ${p.country}`, lang: p.lang, hello: p.hello }))
  const mine: Chosen[] = saved.map(p => ({ ...p.pin!, title: (p.caption || p.phrase).slice(0, 60), saved: p.at }))
  const markers: MapPlace[] = [...mine.map(p => ({ lat: p.lat, lon: p.lon, label: p.title.slice(0, 26), saved: true })), ...PINS.map(p => ({ lat: p.lat, lon: p.lon, label: p.city, lang: LANGUAGES[p.lang], saved: false }))]
  const find = (p: MapPlace) => [...mine, ...cities].find(x => x.lat === p.lat && x.lon === p.lon)!
  const q = query.trim().toLowerCase()
  const found: [string, () => void][] = !q ? [] : [
    ...[...mine, ...cities].filter(p => (p.title + ' ' + (p.lang ? LANGUAGES[p.lang] : '')).toLowerCase().includes(q)).map(p => [p.title, () => move(p, p.saved ? 13 : 11)] as [string, () => void]),
    ...COUNTRIES.filter(n => n.toLowerCase().includes(q)).map(n => [n, () => { const at = middleOf(n); if (at) move({ ...at, title: n }, 6) }] as [string, () => void]),
  ].slice(0, 6)
  const country = chosen && (countryAt(chosen) ?? '')
  const web = (p: Point) => void Linking.openURL(`https://www.openstreetmap.org/?mlat=${p.lat.toFixed(4)}&mlon=${p.lon.toFixed(4)}#map=15/${p.lat.toFixed(4)}/${p.lon.toFixed(4)}`)
  const post = (p: Point) => { preparePost('', '', p); router.push('/app/journal') }
  const drop = (at: number) => { const left = rows.map(r => (r.at === at ? { ...r, pin: undefined } : r)); void savePosts(JSON.stringify(left)).then(() => { setRows(left); setChosen(undefined); setNote('The pin was removed. Your post is still under On this device.') }, () => setNote('That could not be saved.')) }
  const acts = (p: Chosen): Act[] => [
    ...(p.hello ? [{ label: `Hear “${p.hello}”`, icon: 'volume-2' as const, run: () => void say(p.hello!, p.lang!) }] : []),
    { label: 'Show on the map', icon: 'map-pin', run: () => move(p) }, { label: 'Write a post from here', icon: 'edit-3', run: () => post(p) }, { label: 'Open in OpenStreetMap', icon: 'external-link', run: () => web(p) },
    ...(p.saved ? [{ label: 'Remove this pin', icon: 'trash-2' as const, danger: true, confirm: 'The pin is taken off the map. Your post stays.', run: () => drop(p.saved!) }] : []),
  ]
  const info = chosen && <Card style={{ backgroundColor: c.card, padding: 16, gap: 8 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}><View style={{ flex: 1 }}><T kind="strong">{chosen.title}</T><T kind="small">{[country && !chosen.title.includes(country) ? country : '', pinLabel(chosen)].filter(Boolean).join(' · ')}</T></View><IconButton icon="x" label="Close" onPress={() => setChosen(undefined)} /></View>
    {chosen.lang ? <T>{LANGUAGES[chosen.lang]}{NATIVE_NAMES[chosen.lang] !== LANGUAGES[chosen.lang] ? ` · ${NATIVE_NAMES[chosen.lang]}` : ''}</T> : null}
    {!!country && spokenIn(country) > 0 && <T kind="small">{spokenIn(country)} languages are recorded in {country}.</T>}
    <Row>
      {chosen.hello && <Button icon="volume-2" label={chosen.hello} onPress={() => void say(chosen.hello!, chosen.lang!)} />}
      {chosen.lang && chosen.lang !== 'en' && <Button icon="book-open" label={`Learn ${LANGUAGES[chosen.lang]}`} onPress={() => { const l = chosen.lang!; app.update(d => ({ profile: { ...d.profile, target: l, targets: [...new Set([...d.profile.targets, l])] } })); router.push('/app/learn') }} />}
      <Button icon="edit-3" label="Post from here" onPress={() => post(chosen)} />
    </Row>
  </Card>
  const search = <View style={{ backgroundColor: c.card, borderRadius: 14 }}>
    <SearchBar label="Find a city, country or pin" value={query} onChange={setQuery} placeholder="Manila, Japan, Swahili…" />
    {!!q && <View style={{ padding: 6 }}>{found.map(([name, run]) => <Button key={name} kind="plain" icon="map-pin" label={name} onPress={run} style={{ justifyContent: 'flex-start' }} />)}
      {!found.length && <Button kind="plain" icon="external-link" label={`Search OpenStreetMap for “${query.trim().slice(0, 24)}”`} onPress={() => void Linking.openURL('https://www.openstreetmap.org/search?query=' + encodeURIComponent(query.trim()))} style={{ justifyContent: 'flex-start' }} />}</View>}
  </View>
  const list = (title: string, items: Chosen[], empty = '') => <View style={{ flex: content >= 760 ? 1 : undefined, minWidth: 0, gap: 4 }}>
    <T kind="heading">{title}</T>
    {items.map(p => <Hold key={p.title + p.lat} title={p.title} label={`Show ${p.title}`} acts={acts(p)} onPress={() => move(p)} style={{ borderBottomWidth: 1, borderColor: c.line }}>
      <View style={{ paddingVertical: 10 }}><T lines={1}>{p.title}</T><T kind="small">{p.lang ? `${LANGUAGES[p.lang]} · ${p.hello}` : `${countryAt(p) ?? 'Approximate place'} · ${pinLabel(p)}`}</T></View></Hold>)}
    {!items.length && <T kind="small">{empty}</T>}
  </View>
  const near = [...cities].sort((a, b) => +(b.lang === app.lang) - +(a.lang === app.lang)).slice(0, 6)
  return <Screen title="Maps" width={1080}>
    <PinMap tall places={markers} pin={chosen && !chosen.lang && !chosen.saved ? chosen : undefined} focus={focus} top={search} card={info}
      onPlace={p => move(find(p), 11)} onHold={setHeld} onPin={p => setChosen(p ? { ...p, title: countryAt(p) ?? 'Open water' } : undefined)} />
    <Note text={note} />
    <Button icon="life-buoy" label="I am unfamiliar with this place" onPress={() => router.push('/app/guide')} style={{ alignSelf: 'flex-start' }} />
    <View style={{ flexDirection: content >= 760 ? 'row' : 'column', gap: 28 }}>
      {list('Your pins', mine, 'Add a pin to a post and it appears here and on the map. Pins stay on this device.')}
      {list('Places and their languages', near)}
    </View>
    <T kind="small">The pixel map works offline. Zooming in loads street pictures of the visible area from OpenStreetMap.</T>
    {held && <Sheet title={held.label} acts={acts(find(held))} onClose={() => setHeld(undefined)} />}
  </Screen>
}
