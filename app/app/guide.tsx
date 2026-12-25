import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useRouter } from 'expo-router'
import { CUSTOMS, EMERGENCY, EXTRA, SIGN_NAMES, SIGNS, SITUATIONS } from '../../src/content/guide'
import { PACKS, PHRASES } from '../../src/content/phrases'
import { LANGUAGES, type Lang } from '../../src/core/places'
import { useTheme } from '../../src/design/theme'
import { Button, Card, Columns, Row, Screen, T, useLayout } from '../../src/design/ui'
import { Glyph } from '../../src/design/Glyph'
import { LanguagePicker } from '../../src/features/LanguagePicker'
import { PhraseRow } from '../../src/features/PhraseRow'
import { say } from '../../src/features/useSay'
import { useApp } from '../../src/state'

const HERE = [...new Set([...Object.keys(PACKS), ...Object.keys(EXTRA), ...Object.keys(SIGNS)])].filter(l => l !== 'en') as Lang[]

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
  const line = (pid: string) => PACKS[lang]?.[pid] ?? (EXTRA[lang]?.[pid] ? { native: EXTRA[lang]![pid]!, roman: EXTRA[lang]![pid]! } : undefined)
  const has = (native: string) => app.data.saved.some(s => s.native === native && s.lang === lang)
  const rows = (ids: string[]) => ids.flatMap(pid => { const p = PHRASES.find(x => x.id === pid), l = line(pid); return p && l ? [<PhraseRow key={pid} {...l} meaning={p.en} saved={has(l.native)} onHear={() => void say(l.native, lang)}
    onSave={() => app.update(d => ({ saved: has(l.native) ? d.saved.filter(s => !(s.native === l.native && s.lang === lang)) : [...d.saved, { ...l, meaning: p.en, lang, at: Date.now() }] }))} />] : [] })
  const signs = SIGNS[lang], numbers = EMERGENCY.filter(e => e[2].includes(lang))
  const say_ = now ? rows(now.say) : [], hear = now ? rows(now.hear) : []
  return <Screen title="New to this place" width={1080}>
    <Row style={{ justifyContent: 'space-between' }}>
      <T>Pick where you are. This page works without internet.</T>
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
      <Card style={{ flexGrow: 1 }}><T kind="heading">Say this</T>{say_.length ? say_ : <T kind="small">There are no built-in {LANGUAGES[lang]} phrases for this yet. Point at the signs, or use Translate when you are online.</T>}
        {hear.length > 0 && <><T kind="heading" style={{ marginTop: 12 }}>You may hear</T>{hear}</>}</Card>
    </Columns>}
    <Card>
      <T kind="heading">In an emergency</T>
      {numbers.map(([where, n]) => <View key={where} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, paddingVertical: 6 }}><T>{where}</T><T kind="strong">{n}</T></View>)}
      <T kind="small">{numbers.length ? 'Confirm these numbers when you arrive.' : 'Ask for the local number when you arrive.'} On many mobile networks 112 also connects.</T>
    </Card>
    <Row><Button icon="camera" label="Read a sign" onPress={() => router.push('/app/scan')} /><Button icon="mic" label="Listen to someone" onPress={() => router.push('/app/listen')} /><Button icon="map-pin" label="Open the map" onPress={() => router.push('/app/maps')} /></Row>
    <T kind="small">Phrases and signs were written for this app and have not been checked by native speakers.</T>
  </Screen>
}
