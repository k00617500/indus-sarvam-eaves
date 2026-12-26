import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { PACKS, PHRASES } from '../content/phrases'
import { PURPOSES } from '../core/data'
import { fromFix, withThe, kmBetween, languageName, teachable, type Whereabouts } from '../core/whereabouts'
import type { Point } from '../core/map'
import { isLang, NATIVE_NAMES, type Lang } from '../core/places'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, Note, Row, T } from '../design/ui'
import { Reveal } from '../motion/Reveal'
import { findAddress } from '../platform/places'
import { play } from '../platform/sound'
import { useApp } from '../state'
import { Creature } from './Creature'
import { FIRST_ANIMAL } from '../core/animals'
import { Overlay } from './Overlay'
import { PinMap } from './PinMap'
import { say } from './useSay'
import { findMe } from './whereAmI'

const PAGES = 6
/** After a scan or a recording: where this is, what people speak there, and one tap at a time until the language is ready to learn. */
export function PlaceSetup({ found, onClose }: { found: Whereabouts; onClose: () => void }) {
  const app = useApp()
  const c = useTheme()
  const router = useRouter()
  const [page, setPage] = useState(1)
  const choices = teachable(found, isLang)
  const [lang, setLang] = useState<Lang | undefined>(choices[0])
  const [purposes, setPurposes] = useState(app.data.profile.purposes)
  const [minutes, setMinutes] = useState(app.data.profile.minutes)
  const [fix, setFix] = useState<Point | undefined>(found.by === 'gps' ? found.at : undefined)
  const [gps, setGps] = useState('')
  const [done, setDone] = useState(0)
  const [call, setCall] = useState(0)
  const [spot, setSpot] = useState(found.at)
  // The town itself, once the person opens the map. Without a connection the middle of the country stays.
  useEffect(() => { if (page !== 2 || found.by !== 'photo' || !found.place.includes(',')) return; const stop = new AbortController(); void findAddress(found.place, stop.signal).then(r => { if (r[0]) { setSpot(r[0]); setTown(true) } }, () => {}); return () => stop.abort() }, [page])
  const [town, setTown] = useState(false)
  const animal = app.data.profile.animal ?? FIRST_ANIMAL
  const me = fix && fromFix(fix)
  /** The photo can be from somewhere else than where the person is standing. */
  const elsewhere = !!me && found.by !== 'gps' && me.country !== found.country
  const locate = (ask: boolean) => { setGps('Finding you…'); void findMe(ask).then(p => { setFix(p ?? undefined); setGps(p ? '' : ask ? 'Your location is not available. The map shows the place from what you captured.' : '') }) }
  useEffect(() => { if (!fix) locate(false) }, [])

  const steps = lang ? [`Making ${languageName(lang)} your first language to learn`, 'Choosing the scenes that fit you', PACKS[lang] ? `Opening ${PHRASES.length} built-in phrases` : 'Preparing online lessons'] : []
  useEffect(() => {
    if (page !== 5 || !lang) return
    app.update(d => ({
      profile: { ...d.profile, target: lang, targets: [...new Set([lang, ...d.profile.targets])], purposes, minutes },
      visited: [...d.visited.filter(v => v.place !== found.place), { place: found.place, lang, at: Date.now() }].slice(-50),
    }))
    setCall(n => n + 1)
    const timers = [700, 1400, 2100].map((ms, i) => setTimeout(() => setDone(i + 1), ms))
    timers.push(setTimeout(() => { play('done'); setCall(n => n + 1); setPage(6) }, 2900))
    return () => timers.forEach(clearTimeout)
  }, [page])

  const hello = lang ? PACKS[lang]?.[PHRASES[0]!.id] : undefined
  const pick = (on: boolean, title: string, sub: string, run: () => void) => <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} aria-pressed={on} accessibilityState={{ selected: on }} onPress={run}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? c.action : c.rim, backgroundColor: on ? c.tint : c.pane }}>
    <View style={{ flex: 1 }}><T kind="strong" color={c.ink}>{title}</T>{!!sub && <T kind="small">{sub}</T>}</View><Glyph name={on ? 'check-circle' : 'circle'} size={20} color={on ? c.action : c.muted} /></Pressable>
  const next = (label: string, off = false) => <Row style={{ justifyContent: 'space-between' }}>
    {page > 1 ? <Button kind="plain" icon="arrow-left" label="Back" onPress={() => setPage(page - 1)} /> : <Button kind="plain" label="Not now" onPress={onClose} />}
    <Button kind="primary" icon="arrow-right" label={label} disabled={off} onPress={() => setPage(page + 1)} /></Row>
  const foot = page === 1 ? next(lang ? 'Set up Eaves for here' : 'See it on the map') : page === 2 ? (lang ? next('Continue') : <Button kind="primary" label="Done" onPress={onClose} />) : page === 3 ? next('Continue', !lang) : page === 4 ? next('Get it ready')
    : page === 6 ? <Row><Button kind="primary" icon="play" label="Start the first lesson" onPress={() => { onClose(); router.push('/app/learn') }} /><Button label="Stay here" onPress={onClose} /></Row> : undefined
  return <Overlay label="Set up this place" step={page} of={PAGES} onClose={onClose} foot={foot}><Reveal key={page} style={{ gap: 16 }}>
    {page === 1 && <>
      <View style={{ alignItems: 'center' }}><Creature id={animal} size={132} call={call} /></View>
      <View style={{ gap: 4 }}><T kind="small" center>{found.by === 'language' ? `${languageName(found.heard!)} is at home in` : elsewhere ? 'This was taken in' : 'You are in'}</T><T kind="title" center>{withThe(found.place)}</T>
        {!!found.clue && <T kind="small" center>From “{found.clue}” in the photo</T>}
        {!!found.now && <T kind="small" center>You are in {withThe(found.now)} right now.</T>}</View>
      <T kind="label">People there mostly speak</T>
      <View style={{ gap: 8 }}>{found.langs.map((l, i) => <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingHorizontal: 16, borderRadius: 14, backgroundColor: i ? c.pane : '#22577A' }}><T kind="heading" color={i ? c.muted : '#fff'}>{i + 1}</T><T kind="strong" style={{ flex: 1 }}>{languageName(l)}</T>{isLang(l) && NATIVE_NAMES[l] !== languageName(l) && <T>{NATIVE_NAMES[l]}</T>}</View>)}</View>
    </>}
    {page === 2 && <>
      <T kind="title">{me && !elsewhere ? 'You are here' : elsewhere ? 'Where it is' : `Here is ${withThe(found.place)}`}</T>
      <PinMap pin={fix && !elsewhere ? fix : spot} onPin={() => {}} focus={fix && !elsewhere ? { ...fix, zoom: 13 } : spot && { ...spot, zoom: town ? 11 : 4 }} />
      {me && <T>{elsewhere ? `You are in ${withThe(me.place)} now${spot ? `, about ${Math.round(kmBetween(fix!, spot) / 10) * 10} km from ${town ? found.place.split(',')[0] : 'the middle of that country'}` : ''}.` : `Your device places you in ${withThe(me.place)}.`}</T>}
      {!fix && <Button icon="navigation" label="Find me with GPS" onPress={() => locate(true)} style={{ alignSelf: 'flex-start' }} />}
      <Note text={gps} />
    </>}
    {page === 3 && <>
      <T kind="title">Learn their language?</T>
      <View style={{ gap: 8 }}>{choices.map(l => pick(lang === l, languageName(l), [NATIVE_NAMES[l] !== languageName(l) ? NATIVE_NAMES[l] : '', PACKS[l] ? 'lessons work offline' : 'online lessons', app.data.profile.targets.includes(l) ? 'already on your list' : ''].filter(Boolean).join(' · '), () => setLang(l)))}</View>
      <T kind="small">Your other languages stay on your list.</T>
    </>}
    {page === 4 && <>
      <T kind="title">What will you use it for?</T>
      <Row>{Object.entries(PURPOSES).map(([k, p]) => <Button key={k} label={p.label} selected={purposes.includes(k)} onPress={() => setPurposes(purposes.includes(k) ? purposes.filter(x => x !== k) : [...purposes, k])} />)}</Row>
      <T kind="label">Minutes a day</T>
      <Row>{[5, 10, 15, 20].map(m => <Button key={m} label={`${m}`} selected={minutes === m} onPress={() => setMinutes(m)} style={{ minWidth: 64 }} />)}</Row>
    </>}
    {page === 5 && <>
      <View style={{ alignItems: 'center' }}><Creature id={animal} size={180} call={call} /></View>
      <T kind="title" center>Welcome to {withThe(found.place)}</T>
      <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>{steps.map((s, i) => <View key={s} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', opacity: i <= done ? 1 : .35 }}><Glyph name={i < done ? 'check-circle' : 'loader'} size={20} color={i < done ? '#80ED99' : c.muted} /><T>{s}</T></View>)}</View>
    </>}
    {page === 6 && lang && <>
      <View style={{ alignItems: 'center' }}><Creature id={animal} size={180} call={call} onPress={() => setCall(call + 1)} /></View>
      <T kind="title" center>You are all set</T>
      <T center>{languageName(lang)} is now your first language to learn.</T>
      {hello && <View style={{ alignItems: 'center', gap: 8 }}><T kind="script" center>{hello.native}</T>{hello.roman !== hello.native && <T kind="small">{hello.roman}</T>}<Button icon="volume-2" label="Hear hello" onPress={() => void say(hello.native, lang)} /></View>}
    </>}
  </Reveal></Overlay>
}
