import { useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { drawn, LANDS, type Item, type Land } from '../core/signLands'
import { Flag } from '../design/Flag'
import { Tabs } from '../design/Tabs'
import { useTheme } from '../design/theme'
import { Bar, Button, Card, Field, Row, T, useLayout } from '../design/ui'
import { play } from '../platform/sound'
import { useApp } from '../state'
import { HandShape } from './HandShape'
import { SignCamera, signCamera } from './SignCamera'
import { Demo, SignFigure } from './SignDemo'

const USA = { id: 'us', country: 'United States', name: 'American Sign Language' }

/** Every country Eaves knows, the learner's own first. */
export function LandPicker({ open, mine, onPick }: { open: string; mine: string; onPick: (id: string) => void }) {
  const c = useTheme(), { content } = useLayout()
  const [all, setAll] = useState(false), [find, setFind] = useState('')
  const lands = [USA, ...LANDS], now = lands.find(l => l.id === open) ?? USA
  const wanted = find.trim().toLowerCase()
  const shown = lands.filter(l => !wanted || (l.country + ' ' + l.name).toLowerCase().includes(wanted)).sort((a, b) => Number(b.id === mine) - Number(a.id === mine) || a.country.localeCompare(b.country))
  const each = `${100 / (content >= 900 ? 4 : content >= 600 ? 3 : content >= 380 ? 2 : 1)}%` as const
  return <Card style={{ gap: 12 }}>
    <Row style={{ justifyContent: 'space-between' }}>
      <Row style={{ flexShrink: 1, flexWrap: 'nowrap' }}><Flag region={now.id} /><View style={{ flexShrink: 1 }}><T kind="heading">{now.name}</T><T kind="small">{now.country}</T></View></Row>
      <Button icon={all ? 'x' : 'globe'} label={all ? 'Close' : `Choose from ${lands.length} countries`} onPress={() => { setAll(!all); setFind('') }} />
    </Row>
    {all && <>
      <Field label="Find a country or sign language" value={find} onChangeText={setFind} autoCorrect={false} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4 }}>
        {shown.map(l => <View key={l.id} style={{ width: each, padding: 4 }}><Pressable accessibilityRole="button" accessibilityLabel={`${l.country}, ${l.name}`} accessibilityState={{ selected: l.id === open }} onPress={() => { onPick(l.id); setAll(false); setFind('') }}
          style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: l.id === open ? c.accent : c.rim, backgroundColor: c.soft }}>
          <Flag region={l.id} /><View style={{ flex: 1 }}><T kind="strong">{l.country}</T><T kind="small">{l.name}</T></View>
        </Pressable></View>)}
        {!shown.length && <T kind="small" style={{ padding: 8 }}>No country here matches that.</T>}
      </View>
    </>}
  </Card>
}

function Picture({ item, size }: { item: Item; size: number }) {
  if (item.sign) return <SignFigure sign={item.sign} t={1} width={size * 1.25} height={size} close label="" />
  return item.air ? <HandShape letter={item.air === 'J' ? 'I' : 'D'} size={size} /> : <HandShape shape={item.shape} pose={item.pose} size={size} />
}
/** The first shapes of one country: watch, copy, then name the hand without help. */
export function SignLand({ land }: { land: Land }) {
  const app = useApp(), c = useTheme(), { content, short } = useLayout()
  const [part, setPart] = useState(0), [at, setAt] = useState(0), [mode, setMode] = useState<'learn' | 'quiz'>('learn')
  const [guess, setGuess] = useState<number | null>(null), [live, setLive] = useState(false), [hands, setHands] = useState(0)
  const items = land.sets[part]!.items, item = items[at]!, lefty = app.data.profile.hand === 'left'
  const id = (i: number) => `p:self-${land.id}-${part}-${i}`, saved = app.data.signs, known = items.filter((_, i) => saved.includes(id(i))).length
  const save = () => app.update(d => d.signs.includes(id(at)) ? {} : { signs: [...d.signs, id(at)] })
  const go = (i: number) => { setAt((i + items.length) % items.length); setGuess(null) }
  // Two items can share one hand, so an answer that looks the same as the right one is never offered.
  const looks = (x: Item) => x.sign?.id ?? `${x.air ?? x.shape}${x.pose ?? ''}`
  const answers = useMemo(() => {
    const others = items.map((_, i) => i).filter(i => looks(items[i]!) !== looks(item)).sort((a, b) => (a * 7 + at * 5) % 11 - (b * 7 + at * 5) % 11 || a - b).slice(0, 3)
    return [...others, at].sort((a, b) => (a * 13 + at * 3) % 7 - (b * 13 + at * 3) % 7 || a - b)
  }, [items, at])
  const narrow = content < 700, inner = Math.floor(narrow ? content - (content < 400 ? 74 : 82) : Math.min(1080, content - 72) / 2 - 56), stage = short ? 220 : narrow ? 260 : 330
  const quiz = mode === 'quiz', right = guess === at, each = `${100 / (content >= 900 ? 9 : content >= 600 ? 7 : 4)}%` as const
  const answer = (i: number) => { setGuess(i); if (i === at) save(); if (app.data.sound) play(i === at ? 'right' : 'wrong') }
  return <>
    {land.sets.length > 1 && <Tabs label="Lesson" tabs={land.sets.map((s, i) => [String(i), s.name] as const)} open={String(part)} onOpen={k => { setPart(+k); setAt(0); setGuess(null) }} />}
    <View style={{ flexDirection: narrow ? 'column' : 'row', gap: 20, alignItems: 'stretch' }}>
      <Card style={{ flex: narrow ? undefined : 1, minWidth: 0 }}>
        <Row style={{ justifyContent: 'space-between', minHeight: 46 }}><T kind="title">{quiz && guess === null ? '?' : item.label}</T><T kind="small">{at + 1} of {items.length}</T></Row>
        <View style={{ alignItems: 'center', gap: 10 }}><Demo sign={item.sign} shape={item.shape} pose={item.pose} letter={item.air ?? (quiz ? '' : item.label)} spoken={quiz && guess === null ? 'A hand to name' : undefined} width={inner} height={stage} mirror={lefty} tight={narrow} /></View>
        {!quiz && <T>{item.how}</T>}
        <Row style={{ justifyContent: 'space-between' }}><Button icon="arrow-left" label="Previous" onPress={() => go(at - 1)} /><Button kind={quiz && guess === null ? 'quiet' : 'primary'} icon="arrow-right" label="Next" onPress={() => go(at + 1)} /></Row>
      </Card>
      <Card style={{ flex: narrow ? undefined : 1, minWidth: 0 }}>
        <Tabs label="Practice" tabs={[['learn', 'Copy it'], ['quiz', 'Name the hand']] as const} open={mode} onOpen={m => { setMode(m); setGuess(null) }} />
        {quiz ? <View style={{ gap: 12 }}>
          <T>What does this hand mean?</T>
          <Row>{answers.map(i => <Button key={i} label={items[i]!.label} selected={guess !== null && i === at} disabled={guess !== null && i !== at && i !== guess} kind={guess === i && !right ? 'danger' : 'quiet'} onPress={() => { if (guess === null) answer(i) }} style={{ minWidth: 72, minHeight: 56 }} />)}</Row>
          <View accessibilityLiveRegion="polite">{guess !== null && <T kind={right ? 'strong' : 'body'} color={right ? c.accent : c.ink}>{right ? `Yes, that is ${item.label}.` : `This is ${item.label}. ${item.how}`}</T>}</View>
        </View> : <View style={{ gap: 12 }}>
          {live ? <><SignCamera box={{ width: inner, height: Math.max(200, Math.round(inner * .7)) }} onClose={() => setLive(false)} onHands={h => setHands(h.length)} /><T>{hands === 0 ? 'Show your hands.' : hands === 1 ? 'One hand is in the picture.' : 'Both hands are in the picture.'}</T></>
            : <><T>Watch the hand, drag it to see its other sides, then make the same shape.</T>{signCamera && <Button icon="camera" label="Open the practice mirror" onPress={() => setLive(true)} />}</>}
          <Button kind="primary" icon="check" label={saved.includes(id(at)) ? 'Marked as done' : 'I made this shape'} disabled={saved.includes(id(at))} onPress={() => { save(); if (app.data.sound) play('right') }} />
          <T kind="small">{signCamera ? 'The mirror shows your joints and keeps the picture on this device. It does not score these shapes.' : 'The practice mirror works in the browser version of Eaves.'}</T>
        </View>}
        <T kind="small">{land.note}</T>
      </Card>
    </View>
    <Card>
      <Row style={{ justifyContent: 'space-between' }}><T kind="heading">{land.sets[part]!.name}</T><T kind="small">{known} of {items.length} done</T></Row>
      <Bar value={known / items.length} label="Shapes done" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4 }}>
        {items.map((x, i) => <View key={x.label} style={{ width: each, padding: 4 }}><Pressable accessibilityRole="button" accessibilityLabel={`${x.label}${saved.includes(id(i)) ? ', done' : ''}`} accessibilityState={{ selected: i === at }} onPress={() => { setMode('learn'); go(i) }}
          style={{ height: 116, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12, borderWidth: 1, borderColor: i === at ? c.accent : 'transparent', backgroundColor: saved.includes(id(i)) ? c.tint : c.soft }}>
          <Picture item={x} size={66} /><T kind="strong" center lines={1} color={saved.includes(id(i)) ? c.accent : c.ink}>{x.label}</T>
        </Pressable></View>)}
      </View>
    </Card>
    <T kind="small">{drawn(land) ? `Drawn for Eaves from: ${land.source}. No Deaf signer has reviewed these drawings, and signs vary by region.` : 'Know a published chart or a Deaf teacher who could check one? Tell us in the community, and this country can get its own lesson.'}</T>
  </>
}
