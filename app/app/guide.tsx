import { useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useRouter } from 'expo-router'
import { CUSTOMS, EMERGENCY, EXTRA, SIGN_NAMES, SIGNS, SITUATIONS } from '../../src/content/guide'
import { PACKS, PHRASES } from '../../src/content/phrases'
import { LANGUAGES, type Lang } from '../../src/core/places'
import { adopt } from '../../src/core/adopt'
import { around, type Around } from '../../src/core/around'
import { findCities } from '../../src/core/cities'
import type { Point } from '../../src/core/map'
import { PinMap } from '../../src/features/PinMap'
import { SearchBar } from '../../src/features/SearchBar'
import { findAddress } from '../../src/platform/places'
import { useTheme } from '../../src/design/theme'
import { Button, Card, Columns, Row, Screen, T, useLayout } from '../../src/design/ui'
import { Glyph } from '../../src/design/Glyph'
import { LanguagePicker } from '../../src/features/LanguagePicker'
import { PhraseRow } from '../../src/features/PhraseRow'
import { say } from '../../src/features/useSay'
import { useApp } from '../../src/state'

const HERE = Object.keys(LANGUAGES).filter(l => l !== 'en') as Lang[]

/** Help for someone who does not know a place. Every word on it is stored in the app. */
export default function Guide() {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const { content } = useLayout()
  const [lang, setLang] = useState<Lang>(HERE.includes(app.lang) ? app.lang : 'tl')
  const [picking, setPicking] = useState(false)
  const [id, setId] = useState('')
  const now = SITUATIONS.find(s => s.id === id)
  const [query, setQuery] = useState(''), [pin, setPin] = useState<Point>(), [focus, setFocus] = useState<Point & { zoom?: number }>()
  const [here, setHere] = useState<Around | null>(), [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  const asked = useRef(0)
  /** The language of a place is taught straight away. Any other one heard there is a tap away. */
  const learn = (code: string) => {
    if (!adopt(code)) return
    setLang(code)
    if (code !== 'en') app.update(d => ({ profile: { ...d.profile, target: code, targets: [...new Set([...d.profile.targets, code])] } }))
  }
  const pinned = (p: Point | undefined, move = false) => {
    asked.current++; setBusy(false); setPin(p); setQuery(''); setNote('')
    if (!p) return setHere(undefined)
    if (move) setFocus({ ...p, zoom: 9 })
    const found = around(p)
    setHere(found)
    if (found?.langs[0]) learn(found.langs[0])
  }
  const q = query.trim(), cities = q ? findCities(q, 4) : []
  async function search() {
    if (q.length < 2) return
    if (cities[0]) return pinned({ lat: cities[0].lat, lon: cities[0].lon }, true)
    const mine = ++asked.current
    setBusy(true); setNote('')
    try {
      const first = (await findAddress(q))[0]
      if (mine !== asked.current) return
      if (first) pinned({ lat: first.lat, lon: first.lon }, true); else { setBusy(false); setNote(`Nothing was found for “${q}”.`) }
    } catch { if (mine === asked.current) { setBusy(false); setNote('Address search needs a connection. City names work without one.') } }
  }
  const search_ = <View style={{ gap: 6 }}>
    <View style={{ backgroundColor: '#0E0F13', borderRadius: 26 }}><SearchBar label="Where are you right now?" value={query} onChange={t => { asked.current++; setBusy(false); setQuery(t); setNote('') }} onSubmit={() => void search()} placeholder="City, street or landmark" /></View>
    {!!q && <View style={{ padding: 6, backgroundColor: '#0E0F13', borderRadius: 16 }}>
      {cities.map(x => <Button key={x.city + x.lat} kind="plain" icon="map-pin" label={`${x.city}, ${x.country}`.slice(0, 60)} onPress={() => pinned({ lat: x.lat, lon: x.lon }, true)} style={{ justifyContent: 'flex-start' }} />)}
      <Button icon="search" label={busy ? 'Searching…' : 'Search addresses'} disabled={busy || q.length < 2} onPress={() => { const mine = ++asked.current; setBusy(true); void findAddress(q).then(rows => { if (mine !== asked.current) return; const f = rows[0]; if (f) pinned({ lat: f.lat, lon: f.lon }, true); else { setBusy(false); setNote(`Nothing was found for “${q}”.`) } }, () => { if (mine === asked.current) { setBusy(false); setNote('Address search needs a connection.') } }) }} />
    </View>}
  </View>
  const line = (pid: string) => PACKS[lang]?.[pid] ?? app.data.book[lang + ":" + pid] ?? (EXTRA[lang]?.[pid] ? { native: EXTRA[lang]![pid]!, roman: EXTRA[lang]![pid]! } : undefined)
  const has = (native: string) => app.data.saved.some(s => s.native === native && s.lang === lang)
  const rows = (ids: string[]) => ids.flatMap(pid => { const p = PHRASES.find(x => x.id === pid), l = line(pid); return p && l ? [<PhraseRow key={pid} {...l} meaning={p.en} saved={has(l.native)} onHear={() => void say(l.native, lang)}
    onSave={() => app.update(d => ({ saved: has(l.native) ? d.saved.filter(s => !(s.native === l.native && s.lang === lang)) : [...d.saved, { ...l, meaning: p.en, lang, at: Date.now() }] }))} />] : [] })
  const signs = SIGNS[lang], numbers = EMERGENCY.filter(e => e[2].includes(lang))
  const say_ = now ? rows(now.say) : [], hear = now ? rows(now.hear) : []
  return <Screen title="New to this place" width={1080}>
    <T kind="heading">Where are you right now?</T>
    <PinMap top={search_} pin={pin} focus={focus} onPin={p => pinned(p)} onLocate={p => pinned(p)} />
    {!!note && <T kind="small" color={c.danger}>{note}</T>}
    {here === null && <T kind="small">That spot is far from any town on the list. Pick a place on land.</T>}
    {here && <Card tone="aqua">
      <T kind="heading">{here.city}, {here.country}</T>
      {here.recorded > 0 && <T>{here.recorded} {here.recorded === 1 ? 'language is' : 'languages are'} recorded in {here.country}.</T>}
      {here.langs[0] && <><T kind="small">Heard most around here: {LANGUAGES[here.langs[0] as Lang]}. Choose the one you want to learn.</T>
        <Row>{here.langs.map(l => <Button key={l} label={LANGUAGES[l as Lang]} selected={l === lang} onPress={() => learn(l)} />)}</Row>
        <Row><Button kind="primary" icon="play" label={`Start learning ${LANGUAGES[lang]}`} onPress={() => router.push('/app/learn')} /></Row></>}
    </Card>}
    <Row style={{ justifyContent: 'space-between' }}>
      <T>Then pick the kind of place you are in.</T>
      <Button icon="chevron-down" label={`They speak ${LANGUAGES[lang]}`} onPress={() => setPicking(!picking)} />
    </Row>
    {picking && <LanguagePicker label="What do people speak here?" value={lang} only={HERE} onPick={l => { setLang(l as Lang); setPicking(false) }} onClose={() => setPicking(false)} />}
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{SITUATIONS.map(s => { const on = s.id === id; return <Pressable key={s.id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={s.name} onPress={() => setId(on ? '' : s.id)}
      style={{ width: content >= 900 ? '19%' : content >= 560 ? '31%' : '48%', flexGrow: 1, minHeight: 76, padding: 12, justifyContent: 'space-between', gap: 8, borderRadius: 12, backgroundColor: on ? c.action : c.card }}>
      <Glyph name={s.icon} size={18} color={on ? '#12160A' : c.muted} /><T kind="label" color={on ? '#12160A' : c.ink}>{s.name}</T></Pressable> })}</View>
    {now && <Columns side={<>
      {signs && <Card><T kind="heading">Signs to look for</T>{now.signs.map(k => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, borderBottomWidth: 1, borderColor: c.line }}><T kind="strong" style={{ flex: 1 }}>{signs[k]}</T><T kind="small">{SIGN_NAMES[k]}</T></View>)}</Card>}
      <Card style={{ flexGrow: 1 }}><T kind="heading">Good to know</T>{now.tips.map(t => <View key={t} style={{ flexDirection: 'row', gap: 10 }}><T color={c.muted}>•</T><T style={{ flex: 1 }}>{t}</T></View>)}
        {CUSTOMS[lang] && <><T kind="label">Where {LANGUAGES[lang]} is spoken</T><T>{CUSTOMS[lang]}</T><T kind="small">Customs differ by place and person. Follow what people around you do.</T></>}</Card>
    </>}>
      <Card style={{ flexGrow: 1 }}><T kind="heading">Say this</T>{say_.length ? say_ : <><T kind="small">No saved {LANGUAGES[lang]} phrases for this situation. Download a topic in Learn or use Translate.</T><Button label="Open Learn" onPress={() => router.push('/app/learn')} /></>}
        {hear.length > 0 && <><T kind="heading" style={{ marginTop: 12 }}>You may hear</T>{hear}</>}</Card>
    </Columns>}
    <Card>
      <T kind="heading">In an emergency</T>
      {numbers.map(([where, n]) => <View key={where} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, paddingVertical: 6 }}><T>{where}</T><T kind="strong">{n}</T></View>)}
      <T kind="small">{numbers.length ? 'Confirm these numbers when you arrive.' : 'Ask for the local number when you arrive.'} On many mobile networks 112 also connects.</T>
    </Card>
    <Row><Button icon="camera" label="Read a sign" onPress={() => router.push('/app/scan')} /><Button icon="mic" label="Listen to someone" onPress={() => router.push('/app/listen')} /><Button icon="map-pin" label="Open the map" onPress={() => router.push('/app/maps')} /></Row>
  </Screen>
}
