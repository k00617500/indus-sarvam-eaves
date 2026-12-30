import regions from '../../src/core/regions.json'
import { curriculum } from '../../src/core/curriculum'
import { Tabs } from '../../src/design/Tabs'
import { usePathname } from 'expo-router'
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Platform, Pressable, View } from 'react-native'
import { SCENE_IDS, SCENES, type Scene } from '../../src/content/phrases'
import { landOf } from '../../src/core/signLands'
import { SIGNS } from '../../src/core/signPhrases'
import { ALPHABET, spellable } from '../../src/core/signs'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Chips, Field, IconButton, Row, Screen, T, useLayout } from '../../src/design/ui'
import { Creature } from '../../src/features/Creature'
import { HandShape } from '../../src/features/HandShape'
import { SignCamera, signCamera } from '../../src/features/SignCamera'
import { LandPicker, SignLand } from '../../src/features/SignLand'
import { Demo, SignFigure } from '../../src/features/SignDemo'
import { Ring, useAutoNext, useSignCheck } from '../../src/features/useSignCheck'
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
/** What is saved: a letter or p:sign when the camera saw it, and p:self-… when the person says they did it. */
const own = (id: string) => 'p:self-' + id.replace('p:', '').toLowerCase()

export default function Signs() {
  const app = useApp()
  const c = useTheme()
  const { content, short, height } = useLayout()
  const [tab, setTab] = useState<'letters' | 'phrases'>('letters')
  const [word, setWord] = useState('')
  const [at, setAt] = useState(0)
  const [single, setSingle] = useState('A')
  const [scene, setScene] = useState<Scene>('greet')
  const [signId, setSignId] = useState('hello')
  const [live, setLive] = useState(false), [paused, setPaused] = useState(false)
  const [right, setRight] = useState(false)
  const [cheer, setCheer] = useState(0)

  const hand = app.data.profile.hand, lefty = hand === 'left'
  const choose = (to: 'left' | 'right') => { fresh(); app.update(d => ({ profile: { ...d.profile, hand: to } })) }
  const spelled = spellable(word), spelling = tab === 'letters' && spelled.length > 0, done = spelling && at >= spelled.length
  const letter = spelling ? spelled[Math.min(at, spelled.length - 1)]! : single
  const list = SIGNS.filter(s => s.scene === scene), sign = tab === 'phrases' ? list.find(s => s.id === signId) ?? list[0]! : undefined
  const id = sign ? 'p:' + sign.id : letter, name = sign ? sign.en : letter
  const saved = app.data.signs, checked = saved.includes(id), mine = saved.includes(own(id))
  const save = (what: string) => app.update(d => d.signs.includes(what) ? {} : { signs: [...d.signs, what] })
  const check = useSignCheck(id, sign ? { sign } : { letter }, { lefty, paused, won: () => { save(id); setRight(true); setCheer(n => n + 1); if (app.data.sound) play('right') } })

  /** The demo comes into view when something further down is tapped. */
  const stand = useRef<ComponentRef<typeof View>>(null), picker = useRef<ComponentRef<typeof View>>(null)
  const show = (at = stand) => { if (Platform.OS === 'web') (at.current as unknown as HTMLElement | null)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }) }

  const fresh = () => { check.reset(); setRight(false) }
  const pick = (to: string) => { fresh(); show(); if (sign) return setSignId(to); setSingle(to); setWord(''); setAt(0) }
  const { level, focus } = curriculum(app.data, app.lang)
  const suggested = [...SIGNS].filter(s => !saved.includes('p:' + s.id) && !saved.includes(own('p:' + s.id)))
    .sort((a,b) => Number(focus.includes(b.id)) - Number(focus.includes(a.id)) || a.en.length - b.en.length)
  const step = Math.min(50, level + Math.floor(saved.filter(x => !/^p:self-[a-z]{2}-\d/.test(x)).length / 4))
  const suggestion = suggested[Math.floor((suggested.length - 1) * (step - 1) / 49)] ?? SIGNS[(step + saved.length) % SIGNS.length]!
  const next = () => {
    fresh()
    if (spelling) return setAt(i => i + 1)
    if (!sign) return setSingle(ALPHABET[(ALPHABET.indexOf(single) + 1) % 26]!)
    const to = SIGNS[(SIGNS.indexOf(sign) + 1) % SIGNS.length]!
    setScene(to.scene); setSignId(to.id)
  }
  useAutoNext(right && live && !paused, next)

  // Other pages can cover this one without closing it, so the camera is closed here.
  const here = usePathname().replace(/\/$/, '') === '/app/signs'
  useEffect(() => { if (!here || done) { setLive(false); setRight(false) } }, [here, done])

  const all = sign ? SIGNS.map(s => 'p:' + s.id) : [...ALPHABET], finished = all.filter(x => saved.includes(x) || saved.includes(own(x))).length
  // Two panels side by side, so the sign and your own hands are seen together. With the camera on, a phone stacks them and both shrink to fit one screen.
  const narrow = content < 700, compact = live && (narrow || short), stacked = compact && !short, rest = height - (stacked ? 440 : 260)
  const fit = (part: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, rest * part)))
  const half = (Math.min(1080, content - (content >= 680 && !short ? 72 : 36)) - (narrow ? 10 : 28)) / 2, inner = Math.floor(stacked ? content - 58 : half - (narrow ? 20 : 42)), stage = compact ? fit(stacked ? .45 : 1, 120, 300) : narrow ? Math.round(Math.min(280, inner * 1.55)) : 330
  const panel = { flex: stacked ? undefined : 1, minWidth: 0, ...(narrow ? { padding: 10, gap: 10 } : { minHeight: compact ? 0 : 500 }) } as const
  useEffect(() => { if (compact && Platform.OS === 'web') (stand.current as unknown as HTMLElement | null)?.scrollIntoView({ block: 'start' }) }, [compact, stacked])
  const each = `${100 / (sign ? content >= 900 ? 5 : content >= 600 ? 4 : 2 : content >= 900 ? 13 : content >= 600 ? 9 : 5)}%` as const
  const tile = (key: string, label: string, art: React.ReactNode, on: boolean, tall: number, press: () => void) => {
    const seen = saved.includes(key), self = saved.includes(own(key))
    return <View key={key} style={{ width: each, padding: 4 }}><Pressable accessibilityRole="button" accessibilityLabel={`${label}${seen ? ', checked with the camera' : self ? ', marked by you' : ''}`} accessibilityState={{ selected: on }} onPress={press}
      style={{ height: tall, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12, borderWidth: 1, borderColor: on ? c.accent : 'transparent', backgroundColor: seen ? c.tint : c.soft }}>
      {art}<T kind="strong" center lines={1} color={seen || self ? c.accent : c.ink}>{label}</T>
    </Pressable></View>
  }
  const words = <>{sign?.near && <T kind="label" color={c.accent}>{sign.near}</T>}<T>{sign ? sign.how : TIPS[letter]}</T><T kind="small">{live ? `Shown like a mirror, for your ${lefty ? 'left' : 'right'} hand.` : `Seen from the front, signed with the ${lefty ? 'left' : 'right'} hand.`} Drag the hand to turn it.</T></>
  const camera = <T center={!narrow} kind={narrow ? 'small' : 'body'} color={c.muted}>{signCamera ? 'Turn on the camera and copy the sign. The picture stays on this device and is not kept.' : 'The camera check works in the browser version of Eaves.'}</T>
  const coach = <View accessibilityLiveRegion="polite" style={{ minHeight: narrow ? 40 : 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {compact ? <Ring value={check.fill} done={right} /> : right && <Creature id={app.data.profile.animal || 'myna'} size={narrow ? 40 : 56} call={cheer} />}
      <T style={{ flex: 1 }} kind={right ? 'strong' : compact ? 'small' : 'body'} color={right ? c.accent : c.ink}>{right ? `Done: ${name}. ${paused ? 'Paused.' : 'Next one coming up.'}` : paused ? 'Paused. Press play to go on.' : check.tip}</T>
      <IconButton icon={paused ? 'play' : 'pause'} label={paused ? 'Go on practising' : 'Pause practice'} onPress={() => setPaused(!paused)} />
    </View>
  const limits = sign && live && <T kind="small">The camera checks {/^x+$/.test(sign.look.from) ? 'your movement' : 'your fingers and movement'}, not where you touch or your face.</T>
  const region = regions[app.lang.split('-')[0] as keyof typeof regions] ?? 'us'
  const local = region === 'us' ? 'us' : landOf(region)?.id ?? 'us'
  const [country, setCountry] = useState(local)
  useEffect(() => { setCountry(local); setLive(false) }, [app.lang])
  const land = landOf(country)
  return <Screen width={1200} title="Signs">
    <View ref={picker}><LandPicker open={country} mine={local} onPick={id => { setLive(false); fresh(); setCountry(id); setTimeout(() => show(picker), 60) }} /></View>
    {!hand ? <Card tone="aqua"><T kind="heading">Which hand are you comfortable practising with?</T><T kind="small">The demo and the camera check follow your choice.</T>
      <Row><Button kind="primary" label="Right hand" onPress={() => choose('right')} /><Button kind="primary" label="Left hand" onPress={() => choose('left')} /></Row></Card>
      : <Row><T kind="small">Practising with your {hand} hand.</T><Button kind="plain" icon="repeat" label={`Use my ${lefty ? 'right' : 'left'} hand`} onPress={() => choose(lefty ? 'right' : 'left')} /></Row>}
    {land ? <SignLand key={land.id} land={land} /> : <>
    <Row><T kind="small">ASL · {finished} of {all.length}</T><Button icon="shuffle" label={'Practice · ' + suggestion.en} onPress={() => { fresh(); setTab('phrases'); setScene(suggestion.scene); setSignId(suggestion.id); show() }} /></Row>
    <Tabs label="Signs" tabs={[['letters','Letters'],['phrases','Phrases']] as const} open={tab} onOpen={t => { fresh(); setTab(t) }} />
    {sign ? <Tabs label="Sign topics" tabs={SCENE_IDS.map(s => [s,SCENES[s]] as const)} open={scene} onOpen={s => { fresh(); setScene(s); setSignId(SIGNS.find(x => x.scene === s)!.id) }} />
      : <Field label="Spell a word or your name" value={word} maxLength={16} autoCorrect={false} onChangeText={w => { setWord(w); setAt(0); fresh() }} />}
    {spelling && <Row>{[...spelled].map((l, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Letter ${i + 1}, ${l}`} accessibilityState={{ selected: i === at }} onPress={() => { setAt(i); fresh() }}
      style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: i === at ? c.ink : i < at ? c.tint : c.card }}><T kind="strong" color={i === at ? c.bg : i < at ? c.accent : c.ink}>{l}</T></Pressable>)}</Row>}
    <View ref={stand} style={{ flexDirection: stacked ? 'column' : 'row', gap: narrow ? 10 : 28, alignItems: 'stretch' }}>
      <Card style={panel}>
        <Row style={{ justifyContent: 'space-between', minHeight: 46, flexWrap: 'nowrap' }}><T kind={narrow && name.length > 1 ? 'heading' : 'title'} style={{ flexShrink: 1 }}>{name}</T>{narrow ? !done && <IconButton icon="arrow-right" label="Next" onPress={next} /> : <Button kind={right ? 'primary' : undefined} icon="arrow-right" label="Next" disabled={done} onPress={next} />}</Row>
        <Demo sign={sign} letter={letter} width={inner} height={stage} mirror={live !== lefty} tight={narrow} bare={compact} auto={live ? { on: !paused, set: on => setPaused(!on) } : undefined} />
        {!narrow && words}
      </Card>
      <Card style={panel}>
        {compact && !done ? coach : <Row style={{ justifyContent: 'space-between', minHeight: 46, flexWrap: 'nowrap' }}><T kind={narrow ? 'strong' : 'heading'} style={{ flexShrink: 1 }}>Your turn</T><Ring value={check.fill} done={right || (!live && (checked || mine))} /></Row>}
        {done ? <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
          <Creature id={app.data.profile.animal || 'myna'} size={narrow ? 110 : 180} call={cheer} />
          <T center>You reached the end of {spelled}.</T><Button icon="rotate-ccw" label="Spell it again" onPress={() => { setAt(0); fresh() }} />
        </View> : <>
          {live ? <SignCamera box={{ width: inner, height: compact ? fit(stacked ? .55 : 1.25, 140, Math.round(inner * .75)) : Math.max(stage,inner*.75) }} onHands={check.look} onClose={() => { setLive(false); fresh() }} />
            : <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
              <Creature id={app.data.profile.animal || 'myna'} size={narrow ? 104 : 170} call={cheer} />
              {right ? <T center color={c.muted}>You practised {name}.</T> : !narrow && camera}
              <Row style={{ justifyContent: 'center' }}>
                {signCamera && <Button kind="primary" icon="camera" label={narrow ? 'Camera' : 'Use the camera'} onPress={() => { fresh(); setPaused(false); setLive(true) }} />}
                <Button icon="check" label={mine ? 'Marked as done' : narrow ? 'I did it' : 'I made this sign'} disabled={mine} onPress={() => { save(own(id)); setRight(true); setCheer(n => n + 1); if (app.data.sound) play('right') }} />
              </Row>
            </View>}
          {!compact && live && <>{coach}{limits}</>}
        </>}
      </Card>
    </View>
    {narrow && <Card style={{ gap: 10 }}>{words}{!done && limits}{!live && !done && camera}</Card>}
    <Card>
      <Row style={{ justifyContent: 'space-between' }}><T kind="heading">{sign ? SCENES[scene] : 'Alphabet'}</T><T kind="small">{finished} of {all.length} {sign ? 'signs' : 'letters'} done</T></Row>
      <Bar value={finished / all.length} label={sign ? 'Signs done' : 'Letters done'} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -4 }}>
        {sign ? list.map(s => tile('p:' + s.id, s.en, <SignFigure sign={s} t={.7} width={132} height={108} close label="" />, s === sign, 156, () => pick(s.id)))
          : [...ALPHABET].map(l => tile(l, l, <HandShape letter={l === 'J' ? 'I' : l === 'Z' ? 'D' : l} size={64} />, !spelling && l === single, 108, () => pick(l)))}
      </View>
    </Card>
    <T kind="small">Letter shapes and the letter checker come from ASLNow!, landmarks of volunteers’ hands (MIT licence). Signs were drawn for Eaves from the descriptions at Lifeprint, ASL University and other ASL references. Signs vary by region, and no Deaf signer has reviewed this page. </T></>}
  </Screen>
}
