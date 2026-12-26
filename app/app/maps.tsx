import { Tabs } from '../../src/design/Tabs'
import { useEffect, useRef, useState } from 'react'
import { Linking, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import type { Spot } from '../../src/core/data'
import { COUNTRIES, countryAt, middleOf, pinLabel, type Point } from '../../src/core/map'
import { isLang, NATIVE_NAMES } from '../../src/core/places'
import { preparePost, readPost, type Post } from '../../src/core/posts'
import { FULL } from '../../src/core/whereabouts'
import { FIRST_ANIMAL } from '../../src/core/animals'
import { countryName, WORLD } from '../../src/core/world'
import { useTheme } from '../../src/design/theme'
import { Button, Card, Chips, Field, IconButton, Note, Row, Screen, T } from '../../src/design/ui'
import { Hold, Sheet, type Act } from '../../src/features/Hold'
import { usePortrait } from '../../src/features/Creature'
import { PinMap, type MapPlace } from '../../src/features/PinMap'
import { SearchBar } from '../../src/features/SearchBar'
import { say } from '../../src/features/useSay'
import { CITIES, findCities } from '../../src/core/cities'
import { nameOf } from '../../src/core/languages'
import { adopt } from '../../src/core/adopt'
import { addressAt, findAddress, type Found } from '../../src/platform/places'
import { copyText } from '../../src/platform/share'
import { loadPosts, savePosts } from '../../src/platform/storage'
import { useApp } from '../../src/state'

const spokenIn = (country: string) => WORLD.filter(l => l.countries.some(c => countryName(c) === (FULL[country] ?? country))).length

interface Chosen extends Point { title: string; address?: string; lang?: string; hello?: string; /** A pinned post's time. */ post?: number; photo?: string; /** A saved place's time. */ spot?: number; icon?: Spot['icon'] }
const ICONS: [Spot['icon'], string][] = [['home', 'Home'], ['work', 'Work'], ['study', 'School'], ['star', 'Favourite']]
const asChosen = (p: (typeof CITIES)[number]): Chosen => ({ lat: p.lat, lon: p.lon, title: `${p.city}, ${p.country}`, lang: p.lang, hello: p.hello || undefined })
const ALL_CITIES = CITIES.map(asChosen)
type Show = 'all' | 'spots' | 'posts' | 'cities'

export default function Maps() {
  const router = useRouter()
  const app = useApp()
  const c = useTheme()
  const { name, avatar, animal } = app.data.profile
  const face = usePortrait(animal ?? FIRST_ANIMAL)
  const [chosen, setChosen] = useState<Chosen>()
  const [focus, setFocus] = useState<Point & { zoom?: number }>()
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Found[] | null>(null)
  const [show, setShow] = useState<Show>('all')
  const [rows, setRows] = useState<Post[]>([])
  const [held, setHeld] = useState<MapPlace>()
  const [naming, setNaming] = useState<{ name: string; icon: Spot['icon'] }>()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const spot = useRef<AbortController>(undefined)
  const job = useRef<AbortController>(undefined)
  useEffect(() => { void loadPosts().then(raw => setRows((JSON.parse(raw || '[]') as unknown[]).map(readPost).filter((p): p is Post => !!p))).catch(() => setNote('Your pinned posts could not be loaded.')); return () => job.current?.abort() }, [])

  const spots: Chosen[] = app.data.spots.map(s => ({ lat: s.lat, lon: s.lon, title: s.name, spot: s.at, icon: s.icon }))
  const posts: Chosen[] = rows.filter(p => p.pin).map(p => ({ ...p.pin!, title: (p.caption || p.phrase || 'Post').slice(0, 60), post: p.at, photo: p.photo }))
  const cities = ALL_CITIES
  const all = [...(show === 'all' || show === 'spots' ? spots : []), ...(show === 'all' || show === 'posts' ? posts : []), ...(show === 'all' || show === 'cities' ? cities : [])]
  const markers: MapPlace[] = all.map(p => ({ lat: p.lat, lon: p.lon, label: p.lang ? p.title.split(',')[0]! : p.title.slice(0, 24), lang: p.lang && (nameOf(p.lang) ?? p.lang), hello: p.hello, photo: p.photo, icon: p.icon, kind: p.spot ? 'spot' : p.post ? 'post' : 'city' }))
  const find = (p: Point) => all.find(x => x.lat === p.lat && x.lon === p.lon)

  /** The address of a spot the person picked. A newer pick cancels the older question. */
  const lookUp = (p: Point) => {
    spot.current?.abort(); const stop = spot.current = new AbortController()
    void addressAt(p, stop.signal).then(a => { if (a && !stop.signal.aborted) setChosen(now => now && now.lat === p.lat && now.lon === p.lon ? { ...now, address: [a.name, a.address].filter(Boolean).join(', '), title: now.title === 'Dropped pin' && a.name ? a.name : now.title } : now) }, () => {})
  }
  const open = (to: Chosen, zoom?: number) => { job.current?.abort(); setBusy(false); setChosen(to); setNaming(undefined); setNote(''); setQuery(''); setFound(null); if (zoom) setFocus({ lat: to.lat, lon: to.lon, zoom }) }
  async function search() {
    if (query.trim().length < 2) return
    job.current?.abort(); const stop = job.current = new AbortController()
    setBusy(true); setNote('')
    try { const list = await findAddress(query.trim(), stop.signal); if (!stop.signal.aborted) setFound(list) } catch (e) { if (!stop.signal.aborted) setNote(e instanceof TypeError ? 'Address search needs a connection.' : (e as Error).message) } finally { if (job.current === stop) setBusy(false) }
  }
  // The assistant can open the map at a place.
  const { find: asked } = useLocalSearchParams<{ find?: string }>()
  useEffect(() => { if (!asked) return; router.setParams({ find: undefined }); setQuery(asked); setBusy(true); void findAddress(asked).then(rows => { const f = rows[0]; if (f) open({ lat: f.lat, lon: f.lon, title: f.name, address: f.address }, 14); else setNote(`Nothing was found for “${asked}”.`) }, () => setNote('Address search needs a connection.')).finally(() => setBusy(false)) }, [asked])
  const q = query.trim().toLowerCase()
  const quick: [string, string, () => void][] = !q ? [] : [
    ...[...[...spots, ...posts].filter(p => p.title.toLowerCase().includes(q)), ...findCities(q, 4).map(asChosen)].map(p => [p.title, p.lang ? nameOf(p.lang) ?? '' : p.spot ? 'Your place' : 'Your post', () => open(p, p.lang ? 11 : 15)] as [string, string, () => void]),
    ...COUNTRIES.filter(n => n.toLowerCase().includes(q)).map(n => [n, 'Country', () => { const at = middleOf(n); if (at) open({ ...at, title: n }, 4.6) }] as [string, string, () => void]),
  ].slice(0, 4)
  const web = (p: Point) => void Linking.openURL(`https://www.openstreetmap.org/directions?to=${p.lat.toFixed(5)}%2C${p.lon.toFixed(5)}`)
  const post = (p: Point) => { preparePost('', '', p); router.push('/app/journal') }
  const unpost = (at: number) => { const left = rows.map(r => (r.at === at ? { ...r, pin: undefined } : r)); void savePosts(JSON.stringify(left)).then(() => { setRows(left); setChosen(undefined); setNote('The pin was removed. Your post is still under On this device.') }, () => setNote('That could not be saved.')) }
  const unspot = (at: number) => { app.update(d => ({ spots: d.spots.filter(s => s.at !== at) })); setChosen(undefined) }
  const keep = () => {
    const at = Date.now(), label = naming!.name.trim() || ICONS.find(i => i[0] === naming!.icon)![1]
    app.update(d => ({ spots: [...d.spots, { name: label.slice(0, 40), icon: naming!.icon, lat: chosen!.lat, lon: chosen!.lon, at }].slice(-100) }))
    setChosen({ ...chosen!, title: label, spot: at, icon: naming!.icon }); setNaming(undefined)
  }
  const acts = (p: Chosen): Act[] => [
    ...(p.hello ? [{ label: `Hear “${p.hello}”`, icon: 'volume-2' as const, run: () => void say(p.hello!, p.lang!) }] : []),
    { label: 'Show on the map', icon: 'map-pin', run: () => open(p, 13) }, { label: 'Directions', icon: 'navigation', run: () => web(p) }, { label: 'Write a post from here', icon: 'edit-3', run: () => post(p) },
    ...(p.post ? [{ label: 'Remove this pin', icon: 'trash-2' as const, danger: true, confirm: 'The pin is taken off the map. Your post stays.', run: () => unpost(p.post!) }] : []),
    ...(p.spot ? [{ label: 'Delete this place', icon: 'trash-2' as const, danger: true, confirm: 'It is removed from this device. This cannot be undone.', run: () => unspot(p.spot!) }] : []),
  ]
  const country = chosen && (countryAt(chosen) ?? '')
  const [listed, setListed] = useState<'mine' | 'posts' | 'hello'>('mine')
  const card = chosen && <Card style={{ backgroundColor: '#0E0F13', padding: 16, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
      <View style={{ flex: 1, minWidth: 0 }}><T kind="heading" lines={2}>{chosen.title}</T><T kind="small" lines={3}>{chosen.address ?? [country && !chosen.title.includes(country) ? country : '', pinLabel(chosen)].filter(Boolean).join(' · ')}</T></View>
      <IconButton icon="x" label="Close" onPress={() => { setChosen(undefined); setNaming(undefined) }} />
    </View>
    {chosen.lang ? <T>{nameOf(chosen.lang)}{isLang(chosen.lang) && NATIVE_NAMES[chosen.lang] !== nameOf(chosen.lang) ? ` · ${NATIVE_NAMES[chosen.lang]}` : ''}</T> : null}
    {!!country && spokenIn(country) > 0 && <T kind="small">{spokenIn(country)} languages are recorded in {country}.</T>}
    {naming ? <>
      <Field label="Name this place" value={naming.name} onChangeText={t => setNaming({ ...naming, name: t })} maxLength={40} placeholder="Lola’s house" />
      <Row>{ICONS.map(([icon, label]) => <Button key={icon} label={label} selected={naming.icon === icon} onPress={() => setNaming({ ...naming, icon })} />)}</Row>
      <Row><Button kind="primary" label="Save" onPress={keep} /><Button label="Cancel" onPress={() => setNaming(undefined)} /></Row>
    </> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{([
      ...(chosen.hello ? [['volume-2', chosen.hello, () => void say(chosen.hello!, chosen.lang!)]] : []),
      ...(chosen.lang && chosen.lang !== 'en' ? [['book-open', 'Learn', () => { const l = chosen.lang!; if (!adopt(l)) return; app.update(d => ({ profile: { ...d.profile, target: l, targets: [...new Set([...d.profile.targets, l])] } })); router.push('/app/learn') }]] : []),
      ...(!chosen.spot && !chosen.lang ? [['bookmark', 'Save place', () => setNaming({ name: '', icon: 'star' })]] : []),
      ['navigation', 'Directions', () => web(chosen)], ['edit-3', 'Post', () => post(chosen)],
      ...(chosen.address ? [['copy', 'Copy address', () => void copyText(chosen.address!)]] : []),
      ...(chosen.spot ? [['trash-2', 'Delete', () => setHeld({ ...chosen, label: chosen.title })]] : []),
    ] as [never, string, () => void][]).map(([icon, label, run]) => <Button key={label} icon={icon} label={label} onPress={run} style={{ width: '47%', flexGrow: 1 }} />)}</View>}
  </Card>
  const row = (title: string, sub: string, run: () => void) => <Button key={title + sub} kind="plain" icon="map-pin" label={sub ? `${title} · ${sub}`.slice(0, 80) : title} onPress={run} style={{ justifyContent: 'flex-start' }} />
  const top = <View style={{ gap: 8 }}>
    <View style={{ backgroundColor: '#0E0F13', borderRadius: 26 }}><SearchBar label="Find a city or saved pin" value={query} onChange={t => { job.current?.abort(); setBusy(false); setQuery(t); setFound(null) }} onSubmit={() => void search()} placeholder="Find a city or saved pin" /></View>
    {!!q && <View style={{ padding: 6, backgroundColor: '#0E0F13', borderRadius: 16 }}>
      {!found && quick.map(x => row(...x))}
      {found?.map(f => row(f.name, f.address, () => { open({ lat: f.lat, lon: f.lon, title: f.name, address: f.address }, Math.max(3, Math.min(17, Math.log2(360 / Math.max(f.span, .001)) + .5))) }))}
      {found && !found.length && <T kind="small" style={{ padding: 10 }}>No address matches that.</T>}
      {!found && <Button icon="search" label={busy ? 'Searching…' : `Search addresses for “${query.trim().slice(0, 18)}”`} disabled={busy || q.length < 2} onPress={() => void search()} />}
    </View>}
    {!q && <Chips>{([['all', 'All'], ['spots', 'Mine'], ['posts', 'Posts'], ['cities', `${CITIES.length.toLocaleString('en')} cities`]] as [Show, string][]).map(([k, l]) => <Button key={k} label={l} selected={show === k} onPress={() => setShow(k)} style={{ backgroundColor: show === k ? '#fff' : '#0E0F13F2', borderRadius: 22 }} />)}</Chips>}
  </View>
  const list = (title: string, items: Chosen[], empty: string) => <Card>
    <T kind="heading">{title}</T>
    {items.slice(0, 5).map(p => <Hold key={p.title + p.lat} title={p.title} label={`Show ${p.title}`} acts={acts(p)} onPress={() => open(p, p.lang ? 11 : 15)} style={{ borderBottomWidth: 1, borderColor: c.line }}>
      <View style={{ paddingVertical: 10 }}><T lines={1}>{p.title}</T><T kind="small">{p.lang ? [nameOf(p.lang), p.hello].filter(Boolean).join(' · ') : `${countryAt(p) ?? 'At sea'} · ${pinLabel(p)}`}</T></View></Hold>)}
    {!items.length && <T kind="small">{empty}</T>}
  </Card>
  const near = [...cities].sort((a, b) => +(b.lang === app.lang) - +(a.lang === app.lang))
  return <Screen title="Maps" width={1280}>
    {top}
    <PinMap tall places={markers} pin={chosen} focus={focus} card={card} me={{ name, photo: avatar ?? face }}
      onPlace={p => { const x = find(p); if (x) open(x, x.lang ? 11 : 15) }} onHold={setHeld} onPin={p => { if (!p) {setChosen(undefined); setNaming(undefined); return}; open({ ...p, title: 'Dropped pin' }); lookUp(p) }} />
    <Note text={note} />
    <Row><Button icon="life-buoy" label="I am unfamiliar with this place" onPress={() => router.push('/app/guide')} /><Button icon="globe" label="Places and languages" onPress={() => router.push('/app/explore')} /></Row>
    <Tabs label="map lists" tabs={[['mine', 'My places'], ['posts', 'Pinned posts'], ['hello', 'Say hello in']] as const} open={listed} onOpen={setListed} />
    {listed === 'mine' && list('My places', spots, 'Tap anywhere on the map, then Save place. Home, work or a favourite corner.')}
    {listed === 'posts' && list('Pinned posts', posts, 'Tap the map, then Post, to pin a photo or a phrase where you heard it.')}
    {listed === 'hello' && list('Say hello in', near, '')}
    {held && <Sheet title={held.label} acts={acts(find(held) ?? { ...held, title: held.label, lang: undefined })} onClose={() => setHeld(undefined)} />}
  </Screen>
}
