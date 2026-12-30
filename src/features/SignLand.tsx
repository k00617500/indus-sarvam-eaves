import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { Platform, Pressable, View } from 'react-native'
import { drawn, LANDS, type Item, type Land } from '../core/signLands'
import { Flag } from '../design/Flag'
import { Tabs } from '../design/Tabs'
import { useTheme } from '../design/theme'
import { Bar, Button, Card, Field, IconButton, Row, T, useLayout } from '../design/ui'
import { play } from '../platform/sound'
import { useApp } from '../state'
import { HandShape } from './HandShape'
import { SignCamera, signCamera } from './SignCamera'
import { Demo, SignFigure } from './SignDemo'
import { Ring, useAutoNext, useSignCheck } from './useSignCheck'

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

function Picture({ item: { spell, ...own }, size }: { item: Item; size: number }) {
  const item = spell?.[0] ?? own
  if (item.sign) return <SignFigure sign={item.sign} t={1} width={size * 1.25} height={size} close label="" />
  return item.air ? <HandShape letter={item.air === 'J' ? 'I' : 'D'} size={size} /> : <HandShape shape={item.shape} pose={item.pose} size={size} />
}
/** The first shapes of one country: watch, copy, then name the hand without help. */
export function SignLand({ land }: { land: Land }) {
  const app = useApp(), c = useTheme(), { content, short, height } = useLayout()
  const [part, setPart] = useState(0), [at, setAt] = useState(0), [mode, setMode] = useState<'learn' | 'quiz'>('learn')
  const [guess, setGuess] = useState<number | null>(null), [live, setLive] = useState(false), [paused, setPaused] = useState(false), [won, setWon] = useState(false)
  const items = land.sets[part]!.items, item = items[at]!, lefty = app.data.profile.hand === 'left'
  const id = (i: number) => `p:self-${land.id}-${part}-${i}`, saved = app.data.signs, known = items.filter((_, i) => saved.includes(id(i))).length
  const save = () => app.update(d => d.signs.includes(id(at)) ? {} : { signs: [...d.signs, id(at)] })
  const go = (i: number) => { check.reset(); setAt((i + items.length) % items.length); setGuess(null); setWon(false) }
  const practising = live && mode === 'learn', phrases = land.sets[part]!.name === 'Phrases'
  const others = useMemo(() => (item.spell ? land.sets.flatMap(s => s.items) : items).filter(i => i.shape), [item, items, land])
  const check = useSignCheck(id(at), { ...item, others }, { lefty, paused, won: () => { save(); setWon(true); if (app.data.sound) play('right') } })
  useAutoNext(practising && won && !paused, () => { check.reset(); go(at + 1) })
  const open = () => { check.reset(); setWon(false); setPaused(false); setLive(true) }
  // Two items can share one hand, so an answer that looks the same as the right one is never offered.
  const looks = (x: Item) => x.like ?? x.sign?.id ?? (x.spell && x.label) ?? `${x.air ?? x.shape}${x.pose ?? ''}`
  const answers = useMemo(() => {
    const others = items.map((_, i) => i).filter(i => looks(items[i]!) !== looks(item)).sort((a, b) => (a * 7 + at * 5) % 11 - (b * 7 + at * 5) % 11 || a - b).slice(0, 3)
    return [...others, at].sort((a, b) => (a * 13 + at * 3) % 7 - (b * 13 + at * 3) % 7 || a - b)
  }, [items, at])
  // While the camera is on, the demo and your own hands stay in view together: one above the other on a phone, side by side when it is turned.
  const narrow = content < 700, tight = practising && (narrow || short), beside = !narrow || (tight && short)
  // What is left of the screen after the bars, the name, the instruction and the row with the ring.
  const rest = height - (beside ? 270 : 450), fit = (part: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, rest * part)))
  const inner = Math.floor(tight && beside ? (content - 36 - 12) / 2 - 26 : tight ? content - 62 : narrow ? content - 82 : Math.min(1080, content - 72) / 2 - 56), stage = tight ? fit(beside ? 1 : .45, 120, 300) : short ? 220 : narrow ? 260 : 330
  const pane = { flex: beside ? 1 : undefined, minWidth: 0, ...(tight && { padding: 12, gap: 8 }) } as const
  const top = useRef<ComponentRef<typeof View>>(null)
  useEffect(() => { if (tight && Platform.OS === 'web') (top.current as unknown as HTMLElement | null)?.scrollIntoView({ block: 'start' }) }, [tight, beside])
  const quiz = mode === 'quiz', right = guess === at, each = `${100 / (content >= 900 ? 9 : content >= 600 ? 7 : 4)}%` as const
  const answer = (i: number) => { setGuess(i); if (i === at) save(); if (app.data.sound) play(i === at ? 'right' : 'wrong') }
  return <>
    {land.sets.length > 1 && <Tabs label="Lesson" tabs={land.sets.map((s, i) => [String(i), s.name] as const)} open={String(part)} onOpen={k => { check.reset(); setPart(+k); setAt(0); setGuess(null); setWon(false) }} />}
    <View ref={top} style={{ flexDirection: beside ? 'row' : 'column', gap: tight ? 12 : 20, alignItems: 'stretch' }}>
      <Card style={pane}>
        <Row style={{ justifyContent: 'space-between', minHeight: tight ? 40 : 46, flexWrap: tight ? 'nowrap' : 'wrap' }}><T kind={tight ? 'heading' : 'title'} style={{ flexShrink: 1 }}>{quiz && guess === null ? '?' : item.label}</T><Row style={{ flexWrap: 'nowrap' }}><T kind="small">{at + 1} of {items.length}</T>{tight && <IconButton icon="arrow-right" label="Next" onPress={() => { check.reset(); go(at + 1) }} />}</Row></Row>
        <View style={{ alignItems: 'center', gap: 10 }}><Demo sign={item.sign} shape={item.shape} pose={item.pose} spell={item.spell} letter={item.air ?? (quiz ? '' : item.label)} spoken={quiz && guess === null ? 'A hand to name' : undefined} width={inner} height={stage} mirror={practising !== lefty} tight={narrow} bare={tight} auto={practising ? { on: !paused, set: on => setPaused(!on) } : undefined} /></View>
        {!quiz && !tight && item.sign?.near && <T kind="label" color={c.accent}>{item.sign.near}</T>}{!quiz && (!tight || beside || rest > 250) && <T kind={tight ? 'small' : 'body'}>{item.how}</T>}
        {!tight && <Row style={{ justifyContent: 'space-between' }}><Button icon="arrow-left" label="Previous" onPress={() => { check.reset(); go(at - 1) }} /><Button kind={quiz && guess === null ? 'quiet' : 'primary'} icon="arrow-right" label="Next" onPress={() => { check.reset(); go(at + 1) }} /></Row>}
      </Card>
      <Card style={pane}>
        {!tight && <Tabs label="Practice" tabs={[['learn', 'Copy it'], ['quiz', phrases ? 'Name the sign' : 'Name the hand']] as const} open={mode} onOpen={m => { setMode(m); setLive(false); setGuess(null); setWon(false); check.reset() }} />}
        {quiz ? <View style={{ gap: 12 }}>
          <T>{phrases ? 'What does this sign mean?' : 'What does this hand mean?'}</T>
          <Row>{answers.map(i => <Button key={i} label={items[i]!.label} selected={guess !== null && i === at} disabled={guess !== null && i !== at && i !== guess} kind={guess === i && !right ? 'danger' : 'quiet'} onPress={() => { if (guess === null) answer(i) }} style={{ minWidth: 72, minHeight: 56 }} />)}</Row>
          <View accessibilityLiveRegion="polite">{guess !== null && <T kind={right ? 'strong' : 'body'} color={right ? c.accent : c.ink}>{right ? `Yes, that is ${item.label}.` : `This is ${item.label}. ${item.how}`}</T>}</View>
        </View> : <View style={{ gap: 12 }}>
          {live ? <><Row style={{ flexWrap: 'nowrap', minHeight: 48 }}>
              <Ring value={check.fill} done={won} />
              <View accessibilityLiveRegion="polite" style={{ flex: 1 }}><T kind={won ? 'strong' : tight ? 'small' : 'body'} color={won ? c.accent : c.ink}>{won ? `Well done: ${item.label}. ${paused ? 'Paused.' : 'Next one coming up.'}` : paused ? 'Paused. Press play to go on.' : check.tip || 'Show your hand to the camera.'}</T></View>
              <IconButton icon={paused ? 'play' : 'pause'} label={paused ? 'Go on practising' : 'Pause practice'} onPress={() => setPaused(!paused)} />
            </Row>
            <SignCamera box={{ width: inner, height: tight ? fit(beside ? 1.25 : .55, 140, Math.round(inner * .75)) : Math.max(200, Math.round(inner * .7)) }} onClose={() => setLive(false)} onHands={check.look} /></>
            : <><T>{signCamera ? 'Turn on the camera and copy the hand. The demo repeats until you have it right, then the next one comes by itself.' : 'Watch the hand, drag it to see its other sides, then copy it.'}</T>{signCamera && <Button kind="primary" icon="camera" label="Practise with the camera" onPress={open} />}</>}
          <Button icon="check" label={saved.includes(id(at)) ? 'Marked as done' : phrases ? 'I made this sign' : 'I made this shape'} disabled={saved.includes(id(at))} onPress={() => { save(); if (app.data.sound) play('right') }} />
          <T kind="small">{!signCamera ? 'The camera check works in the browser version of Eaves.' : phrases ? 'The camera checks your fingers and movement, not where you touch or your face. The picture stays on this device.' : 'The camera checks your fingers, your thumb and which way your hand points. The picture stays on this device.'}</T>
        </View>}
        <T kind="small">{phrases ? 'Signs differ between regions and age groups, so people near you may sign some of these another way.' : land.note}</T>
      </Card>
    </View>
    <Card>
      <Row style={{ justifyContent: 'space-between' }}><T kind="heading">{land.sets[part]!.name}</T><T kind="small">{known} of {items.length} done</T></Row>
      <Bar value={known / items.length} label={phrases ? 'Signs done' : 'Shapes done'} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4 }}>
        {items.map((x, i) => <View key={x.label} style={{ width: each, padding: 4 }}><Pressable accessibilityRole="button" accessibilityLabel={`${x.label}${saved.includes(id(i)) ? ', done' : ''}`} accessibilityState={{ selected: i === at }} onPress={() => { setMode('learn'); go(i) }}
          style={{ height: 116, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12, borderWidth: 1, borderColor: i === at ? c.accent : 'transparent', backgroundColor: saved.includes(id(i)) ? c.tint : c.soft }}>
          <Picture item={x} size={66} /><T kind="strong" center lines={1} color={saved.includes(id(i)) ? c.accent : c.ink}>{x.label}</T>
        </Pressable></View>)}
      </View>
    </Card>
    <T kind="small">{phrases || drawn(land) ? `Drawn for Eaves from: ${phrases ? land.phrases : land.source}. No Deaf signer has reviewed these drawings, and signs vary by region.` : 'Know a published chart or a Deaf teacher who could check one? Tell us in the community, and this country can get its own lesson.'}</T>
  </>
}
