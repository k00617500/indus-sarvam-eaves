import { usePathname } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { SCENE_IDS, SCENES, type Scene } from '../../src/content/phrases'
import { draws, follow, shows, SIGNS, type Glimpse, type Sign } from '../../src/core/signPhrases'
import { ALPHABET, SURE, fingerOff, readSign, spellable } from '../../src/core/signs'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Chips, Columns, Field, Row, Screen, T, useLayout } from '../../src/design/ui'
import { Creature } from '../../src/features/Creature'
import { SignCamera, signCamera } from '../../src/features/SignCamera'
import { Demo, SignStill } from '../../src/features/SignDemo'
import { play } from '../../src/platform/sound'
import { useApp } from '../../src/state'

/** What to watch for in each letter. */
const TIPS: Record<string, string> = {
  A: 'Fist, thumb resting at the side.', B: 'Four fingers straight and together, thumb folded across the palm.', C: 'Curve the hand like the letter C, seen from the side.',
  D: 'Index finger up. The others meet the thumb.', E: 'Fingertips bent down to the thumb.', F: 'Index finger and thumb touch. The other three point up.',
  G: 'Index finger and thumb point sideways, side by side.', H: 'Index and middle fingers point sideways together.', I: 'Only the little finger is up.',
  J: 'Little finger up, then draw a J in the air.', K: 'Index and middle fingers up in a V, thumb between them.', L: 'Index finger up, thumb out.',
  M: 'Thumb under three fingers.', N: 'Thumb under two fingers.', O: 'Fingertips meet the thumb in a round shape.', P: 'Like K, but pointing down.',
  Q: 'Like G, but pointing down.', R: 'Index and middle fingers crossed.', S: 'Fist, thumb across the front of the fingers.', T: 'Thumb between the index and middle fingers.',
  U: 'Index and middle fingers up, together.', V: 'Index and middle fingers up, apart.', W: 'Index, middle and ring fingers up.', X: 'Index finger bent like a hook.',
  Y: 'Thumb and little finger out.', Z: 'Index finger draws a Z in the air.',
}
/** The model must put the letter first and be at least this sure. */
const ENOUGH = SURE
/** How long the right shape must be held, in milliseconds. A miss drains at half the speed, so one shaky picture does not start it over. */
const HOLD = 750
/** What is saved: a letter or p:sign when the camera saw it, and p:self-… when the person says they did it. */
const own = (id: string) => 'p:self-' + id.replace('p:', '').toLowerCase()

/** The camera check of one letter or sign. `won` is called once. */
function useCheck(target: string, sign: Sign | undefined, won: () => void) {
  const run = useRef({ fill: 0, tracks: [] as Glimpse[][], over: false, at: 0, tip: '', since: 0 })
  const [seen, setSeen] = useState({ fill: 0, tip: '' })
  const reset = () => { run.current = { fill: 0, tracks: [], over: false, at: 0, tip: '', since: 0 }; setSeen({ fill: 0, tip: '' }) }
  useEffect(reset, [target])
  const look = (hands: readonly Glimpse[], at: number) => {
    const r = run.current
    if (r.over) return
    if (!hands.length || at - r.at > 350) { r.fill = 0; r.tracks = []; r.at = 0 }
    const passed = r.at ? Math.min(150, at - r.at) : 0
    r.at = at
    const add = (by: number, most = 1) => { r.fill = Math.max(0, by > 0 ? Math.max(r.fill, Math.min(most, r.fill + by)) : r.fill + by) }
    let tip: string
    if (!sign && target !== 'J' && target !== 'Z') {
      const reads = hands.map(h => { const all = readSign(h.hand); return { h, best: all[0]!, share: all.find(l => l.letter === target)!.share } }).sort((a, b) => b.share - a.share)
      const top = reads[0], hit = reads.length === 1 && !!top && top.best.letter === target && top.share >= ENOUGH, off = top && fingerOff(top.h.hand, target)
      add(passed / HOLD * (hit ? 1 : -.5))
      tip = reads.length > 1 ? 'Show one hand for a letter.' : !top ? 'Show your hand to the camera.' : hit ? 'Good. Hold it.' : off ? `Check your ${off}.` : `This looks more like ${top.best.letter}.`
    } else {
      r.tracks = follow(r.tracks, hands, at)
      // Only hands that are in this picture can finish a sign.
      const reads = r.tracks.filter(t => t[t.length - 1]!.at === at).map(t => sign ? shows(t, sign.look) : draws(t, target as 'J' | 'Z'))
      const shape = reads.some(x => x.shape), done = (!sign || !sign.left || !sign.right || hands.length === 2) && reads.some(x => x.done)
      if (done) r.fill = Math.max(.5, r.fill)
      add(passed / (done ? 400 : shape ? 800 : -600), done ? 1 : .5)
      if (!done && r.fill > .5) r.fill = .5
      tip = sign?.left && sign.right && hands.length < 2 ? 'Show both hands.' : done ? 'That is the movement.' : !hands.length ? 'Show your hands to the camera.' : shape ? 'Good hand shape. Now make the movement.' : 'Start with the hand shape.'
    }
    // A tip has to last a moment before it is shown, so the words do not flicker.
    if (tip !== r.tip) { r.tip = tip; r.since = at }
    const fill = Math.round(r.fill * 20) / 20
    setSeen(old => { const text = !old.tip || at - r.since > 350 ? tip : old.tip; return old.fill === fill && old.tip === text ? old : { fill, tip: text } })
    if (r.fill >= 1) { r.over = true; won() }
  }
  return { ...seen, look, reset }
}

function Ring({ value, done }: { value: number; done: boolean }) {
  const c = useTheme(), r = 19, round = 2 * Math.PI * r
  return <View accessibilityRole="progressbar" accessibilityLabel="How much of the sign is done" accessibilityValue={{ min: 0, max: 100, now: done ? 100 : Math.round(value * 100) }}>
    <Svg width={46} height={46}><Circle cx={23} cy={23} r={r} stroke={c.rim} strokeWidth={5} fill="none" /><Circle cx={23} cy={23} r={r} stroke={c.accent} strokeWidth={5} fill={done ? c.tint : 'none'} strokeLinecap="round" strokeDasharray={`${round * (done ? 1 : value)} ${round}`} opacity={value > 0 || done ? 1 : 0} transform="rotate(-90 23 23)" /></Svg>
  </View>
}

export default function Signs() {
  const app = useApp()
  const c = useTheme()
  const { content, height, short, two } = useLayout()
  const [tab, setTab] = useState<'letters' | 'phrases'>('letters')
  const [word, setWord] = useState('')
  const [at, setAt] = useState(0)
  const [single, setSingle] = useState('A')
  const [scene, setScene] = useState<Scene>('greet')
  const [signId, setSignId] = useState('hello')
  const [live, setLive] = useState(false)
  const [right, setRight] = useState(false)
  const [cheer, setCheer] = useState(0)

  const spelled = spellable(word), spelling = tab === 'letters' && spelled.length > 0, done = spelling && at >= spelled.length
  const letter = spelling ? spelled[Math.min(at, spelled.length - 1)]! : single
  const list = SIGNS.filter(s => s.scene === scene), sign = tab === 'phrases' ? list.find(s => s.id === signId) ?? list[0]! : undefined
  const id = sign ? 'p:' + sign.id : letter, name = sign ? sign.en : letter
  const saved = app.data.signs, checked = saved.includes(id), mine = saved.includes(own(id))
  const save = (what: string) => app.update(d => d.signs.includes(what) ? {} : { signs: [...d.signs, what] })
  const check = useCheck(id, sign, () => { save(id); setRight(true); setCheer(n => n + 1); if (app.data.sound) play('right') })

  const fresh = () => { check.reset(); setRight(false) }
  const pick = (to: string) => { fresh(); if (sign) return setSignId(to); setSingle(to); setWord(''); setAt(0) }
  const next = () => {
    fresh()
    if (spelling) return setAt(i => i + 1)
    if (!sign) return setSingle(ALPHABET[(ALPHABET.indexOf(single) + 1) % 26]!)
    const to = SIGNS[(SIGNS.indexOf(sign) + 1) % SIGNS.length]!
    setScene(to.scene); setSignId(to.id)
  }
  const forward = useRef(next); forward.current = next
  // With the camera on, both hands are busy, so the next one comes by itself.
  useEffect(() => { if (!right || !live) return; const wait = setTimeout(() => forward.current(), 2600); return () => clearTimeout(wait) }, [right, live])

  // Other pages can cover this one without closing it, so the camera is closed here.
  const here = usePathname().replace(/\/$/, '') === '/app/signs'
  useEffect(() => { if (!here || done) { setLive(false); setRight(false) } }, [here, done])

  const all = sign ? SIGNS.map(s => 'p:' + s.id) : [...ALPHABET], finished = all.filter(x => saved.includes(x) || saved.includes(own(x))).length
  /** On a phone the demo and the camera stand side by side, so both are seen at once. */
  const tight = !two || short, pane = Math.floor((Math.min(content, 1080) - (content >= 680 && !short ? 72 : 36) - 8) / 2), tall = Math.round(Math.max(short ? 116 : 130, Math.min(230, height * .27)))
  const each = `${100 / (sign ? content >= 900 ? 5 : content >= 600 ? 4 : 2 : content >= 900 ? 13 : content >= 600 ? 9 : 5)}%` as const
  const tile = (key: string, label: string, art: React.ReactNode, on: boolean, high: number, press: () => void) => {
    const seen = saved.includes(key), self = saved.includes(own(key))
    return <View key={key} style={{ width: each, padding: 4 }}><Pressable accessibilityRole="button" accessibilityLabel={`${label}${seen ? ', checked with the camera' : self ? ', marked by you' : ''}`} accessibilityState={{ selected: on }} onPress={press}
      style={{ height: high, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12, borderWidth: 1, borderColor: on ? c.accent : 'transparent', backgroundColor: seen ? c.tint : c.soft }}>
      {art}<T kind="strong" center lines={1} color={seen || self ? c.accent : c.ink}>{label}</T>
    </Pressable></View>
  }
  const animal = app.data.profile.animal || 'myna', doneRing = right || (!live && (checked || mine))
  const mark = () => { save(own(id)); setRight(true); setCheer(n => n + 1); if (app.data.sound) play('right') }
  const open = () => { fresh(); setLive(true) }, close = () => { setLive(false); fresh() }
  const tabs = <Row>{(['letters', 'phrases'] as const).map(t => <Button key={t} label={t === 'letters' ? 'Letters' : 'Phrases'} selected={tab === t} onPress={() => { fresh(); setTab(t) }} />)}</Row>
  const choose = <>
    {sign ? <Chips>{SCENE_IDS.map(s => <Button key={s} label={SCENES[s]} selected={s === scene} onPress={() => { fresh(); setScene(s); setSignId(SIGNS.find(x => x.scene === s)!.id) }} />)}</Chips>
      : <Field label="Spell a word or your name" value={word} maxLength={16} autoCorrect={false} onChangeText={w => { setWord(w); setAt(0); fresh() }} />}
    {spelling && <Row>{[...spelled].map((l, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Letter ${i + 1}, ${l}`} accessibilityState={{ selected: i === at }} onPress={() => { setAt(i); fresh() }}
      style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: i === at ? c.ink : i < at ? c.tint : c.card }}><T kind="strong" color={i === at ? c.bg : i < at ? c.accent : c.ink}>{l}</T></Pressable>)}</Row>}
  </>
  const ended = <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
    <Creature id={animal} size={tight ? 90 : 180} call={cheer} />
    <T center>You reached the end of {spelled}.</T><Button icon="rotate-ccw" label="Again" onPress={() => { setAt(0); fresh() }} />
  </View>
  const hint = right ? live ? `Done: ${name}. Next one coming up.` : `You practised ${name}.` : check.tip
  const limits = live && sign ? <T kind="small">The camera checks {/^x+$/.test(sign.look.from) ? 'your movement' : 'your fingers and movement'}, not where you touch or your face.</T> : null
  const panel = { width: pane, backgroundColor: c.card, borderRadius: 16, padding: 6, gap: 6 } as const
  return <Screen width={1080} title="Signs" lead={tight ? undefined : 'American Sign Language, from letters to emergencies. Watch it, then make it.'}>
    {!short && tabs}
    {!tight && choose}
    {tight ? <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>{short && tabs}<T kind="title" lines={1} style={{ flex: 1 }}>{name}</T><Ring value={check.fill} done={doneRing} /><Button kind={right ? 'primary' : undefined} icon="arrow-right" label="Next" disabled={done} onPress={next} /></Row>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'stretch' }}>
        <View style={panel}>{here && <Demo sign={sign} letter={letter} width={pane - 12} height={tall} mirror={live} tight />}</View>
        <View style={panel}>{done ? ended : live ? <SignCamera onHands={check.look} onClose={close} box={{ width: pane - 12, height: tall + 50 }} />
          : <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 }}>
            <Creature id={animal} size={Math.min(110, tall - 70)} call={cheer} />
            {signCamera && <Button kind="primary" icon="camera" label="Your turn" onPress={open} />}
            <Button icon="check" label={mine ? 'Done' : 'I made it'} disabled={mine} onPress={mark} />
          </View>}</View>
      </View>
      <View accessibilityLiveRegion="polite" style={{ minHeight: 48 }}><T kind={right ? 'strong' : 'body'} color={right ? c.accent : c.ink}>{live || right ? hint : sign ? sign.how : TIPS[letter]}</T></View>
      {limits}
      {!live && signCamera && <T kind="small">The camera picture stays on this device and is not kept. Drag the hand to turn it.</T>}
    </View> : <Columns side={
      <Card style={{ flexGrow: 1, minHeight: 500 }}>
        <Row style={{ justifyContent: 'space-between', minHeight: 46 }}><T kind="heading">Your turn</T><Ring value={check.fill} done={doneRing} /></Row>
        {done ? ended : <>
          {live ? <SignCamera onHands={check.look} onClose={close} />
            : <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
              <Creature id={animal} size={170} call={cheer} />
              <T center color={c.muted}>{right ? hint : signCamera ? 'Turn on the camera and copy the sign. The picture stays on this device and is not kept.' : 'The camera check works in the browser version of Eaves.'}</T>
              <Row style={{ justifyContent: 'center' }}>
                {signCamera && <Button kind="primary" icon="camera" label="Use the camera" onPress={open} />}
                <Button icon="check" label={mine ? 'Marked as done' : 'I made this sign'} disabled={mine} onPress={mark} />
              </Row>
            </View>}
          {live && <View accessibilityLiveRegion="polite" style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {right && <Creature id={animal} size={56} call={cheer} />}
            <T style={{ flex: 1 }} kind={right ? 'strong' : 'body'} color={right ? c.accent : c.ink}>{hint}</T>
          </View>}
          {limits}
        </>}
      </Card>}>
      <Card style={{ flexGrow: 1, minHeight: 500 }}>
        <Row style={{ justifyContent: 'space-between', minHeight: 46 }}><T kind="title" style={{ flexShrink: 1 }}>{name}</T><Button kind={right ? 'primary' : undefined} icon="arrow-right" label="Next" disabled={done} onPress={next} /></Row>
        {here && <Demo sign={sign} letter={letter} width={Math.min(420, Math.floor(content / 2) - 90)} height={300} mirror={live} />}
        <T>{sign ? sign.how : TIPS[letter]}</T>
        <T kind="small">{live ? 'Shown like a mirror, for your right hand.' : 'Seen from the front, signed with the right hand. If you are left-handed, swap the hands.'} Drag to turn it.</T>
      </Card>
    </Columns>}
    {tight && choose}
    <Card>
      <Row style={{ justifyContent: 'space-between' }}><T kind="heading">{sign ? SCENES[scene] : 'Alphabet'}</T><T kind="small">{finished} of {all.length} {sign ? 'signs' : 'letters'} done</T></Row>
      <Bar value={finished / all.length} label={sign ? 'Signs done' : 'Letters done'} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4 }}>
        {sign ? list.map(s => tile('p:' + s.id, s.en, <SignStill sign={s} letter="" size={104} />, s === sign, 156, () => pick(s.id)))
          : [...ALPHABET].map(l => tile(l, l, <SignStill letter={l} size={56} />, !spelling && l === single, 96, () => pick(l)))}
      </View>
    </Card>
    <T kind="small">Letter shapes and the letter checker come from ASLNow!, landmarks of volunteers’ hands (MIT licence). Signs were drawn for Eaves from the descriptions at Lifeprint, ASL University and other ASL references. Signs vary by region, and no Deaf signer has reviewed this page. Indian Sign Language is a different language and is not here yet.</T>
  </Screen>
}
