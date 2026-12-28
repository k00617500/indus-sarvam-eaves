import regions from '../../src/core/regions.json'
import { castFor } from '../../src/content/cast'
import { curriculum } from '../../src/core/curriculum'
import { Tabs } from '../../src/design/Tabs'
import { usePathname } from 'expo-router'
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Linking, Platform, Pressable, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { SCENE_IDS, SCENES, type Scene } from '../../src/content/phrases'
import { draws, follow, shows, SIGNS, type Glimpse, type Sign } from '../../src/core/signPhrases'
import { ALPHABET, SURE, fingerOff, readSign, spellable } from '../../src/core/signs'
import { useTheme } from '../../src/design/theme'
import { Bar, Button, Card, Chips, Field, IconButton, Row, Screen, T, useLayout } from '../../src/design/ui'
import { Creature } from '../../src/features/Creature'
import { HandShape } from '../../src/features/HandShape'
import { SignCamera, signCamera } from '../../src/features/SignCamera'
import { Demo, SignFigure } from '../../src/features/SignDemo'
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
function useCheck(target: string, sign: Sign | undefined, lefty: boolean, won: () => void) {
  const run = useRef({ fill: 0, tracks: [] as Glimpse[][], over: false, at: 0, tip: '', since: 0 })
  const [seen, setSeen] = useState({ fill: 0, tip: '' })
  const reset = () => { run.current = { fill: 0, tracks: [], over: false, at: 0, tip: '', since: 0 }; setSeen({ fill: 0, tip: '' }) }
  useEffect(reset, [target])
  const look = (seenHands: readonly Glimpse[], at: number) => {
    // Movements are written for a right hand, so a left hand is turned around before it is checked.
    const hands = lefty ? seenHands.map(h => ({ ...h, x: -h.x, hand: h.hand.map(([x, y, z]) => [-x!, y!, z!]) })) : seenHands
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
  const { content, short } = useLayout()
  const [tab, setTab] = useState<'letters' | 'phrases'>('letters')
  const [word, setWord] = useState('')
  const [at, setAt] = useState(0)
  const [single, setSingle] = useState('A')
  const [scene, setScene] = useState<Scene>('greet')
  const [signId, setSignId] = useState('hello')
  const [live, setLive] = useState(false)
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
  const check = useCheck(id, sign, app.data.profile.hand === 'left', () => { save(id); setRight(true); setCheer(n => n + 1); if (app.data.sound) play('right') })

  /** The demo comes into view when something further down is tapped. */
  const stand = useRef<ComponentRef<typeof View>>(null)
  const show = () => { if (Platform.OS === 'web') (stand.current as unknown as HTMLElement | null)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }) }

  const fresh = () => { check.reset(); setRight(false) }
  const pick = (to: string) => { fresh(); show(); if (sign) return setSignId(to); setSingle(to); setWord(''); setAt(0) }
  const { level, focus } = curriculum(app.data, app.lang)
  const suggested = [...SIGNS].filter(s => !saved.includes('p:' + s.id) && !saved.includes(own('p:' + s.id)))
    .sort((a,b) => Number(focus.includes(b.id)) - Number(focus.includes(a.id)) || a.en.length - b.en.length)
  const step = Math.min(50, level + Math.floor(saved.length / 4))
  const suggestion = suggested[Math.floor((suggested.length - 1) * (step - 1) / 49)] ?? SIGNS[(step + saved.length) % SIGNS.length]!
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
  // Two panels side by side on every screen, so the sign and your own hands are seen together.
  const narrow = content < 700, half = (Math.min(1080, content - (content >= 680 && !short ? 72 : 36)) - (narrow ? 10 : 28)) / 2, inner = Math.floor(half - (narrow ? 20 : 42)), stage = narrow ? Math.round(Math.min(280, inner * 1.55)) : 330
  const panel = { flex: live && narrow ? undefined : 1, minWidth: 0, ...(narrow ? { padding: 10, gap: 10 } : { minHeight: 500 }) } as const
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
  const coach = <>
    <View accessibilityLiveRegion="polite" style={{ minHeight: narrow ? 40 : 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {right && <Creature id={app.data.profile.animal || 'myna'} size={narrow ? 40 : 56} call={cheer} />}
      <T style={{ flex: 1 }} kind={right ? 'strong' : 'body'} color={right ? c.accent : c.ink}>{right ? `Done: ${name}. Next one coming up.` : check.tip}</T>
    </View>
    {sign && <T kind="small">The camera checks {/^x+$/.test(sign.look.from) ? 'your movement' : 'your fingers and movement'}, not where you touch or your face.</T>}
  </>
  const region=regions[app.lang.split('-')[0] as keyof typeof regions]
  const local=region==='in'?'isl':region==='us'?'asl':'more'
  const [library, change] = useState<'isl'|'asl'|'more'>(local)
  const [shape,pickShape]=useState(0)
  const regional:Record<string,string>={cn:'Chinese',jp:'Japanese',ph:'Filipino',es:'Spanish',fr:'French',de:'German',br:'Brazilian',hk:'Hong Kong',kr:'Korean',it:'Italian',pk:'Pakistan',id:'Indonesian',ru:'Russian',il:'Israeli',tr:'Turkish',th:'Thai',pl:'Polish',se:'Swedish',fi:'Finnish',ke:'Kenyan',my:'Malaysian'}
  const place=regional[region] ? regional[region]+' Sign Language' : 'Sign resources for '+castFor(app.lang)[2]
  const numbers=library==='isl'||region==='jp'
  const forms = library === 'isl'
    ? [['1','point','Raise your index finger.'], ['2','pair','Raise your index and middle fingers.'], ['3','w','Raise your index, middle and ring fingers.'], ['4','four','Raise four fingers with your thumb across your palm.'], ['5','five','Open all five fingers.'], ['6','pinky','Raise your little finger and fold the others.'], ['7','hook','Raise your index finger and bend its tip.'], ['8','three','Raise your thumb, index and middle fingers.'], ['9','nine','Turn a closed hand sideways and point your thumb down.'], ['0','flick','Bring your index finger and thumb together in a circle.']] as const
    : [['1','point','Raise your index finger.'], ['2','pair','Raise two fingers.'], ['3','w','Raise three fingers.'], ['4','four','Raise four fingers.']] as const
  useEffect(()=>{change(local);pickClip('');setLive(false);pickShape(0)},[app.lang])
  const [clip, pickClip] = useState('')
  const [count, detected] = useState(0)
  const sources = [['British Sign Language','https://www.signbsl.com/'],['Auslan','https://auslan.org.au/'],['New Zealand Sign Language','https://www.nzsl.nz/'],['Spread the Sign · World dictionaries','https://www.spreadthesign.com/']]
  return <Screen width={1200} title="Signs">
    <Tabs label="Sign language" open={library} tabs={[['isl','Indian Sign Language'],['asl','American Sign Language'],['more',local==='more'?place:'More languages']] as const} onOpen={v=>{setLive(false); change(v);pickClip('');detected(0)}} />
    {library!=='asl' ? <View style={{flexDirection: narrow ? 'column' : 'row', gap: 20, alignItems: 'stretch'}}>
      <Card style={{flex: 1, minWidth: 0}}>
        <T kind="heading">{numbers?'Number handshapes':'Handshape warm-up'}</T>
        <T kind="small">{numbers?'Face your palm out. Follow the fingers, then try it in the mirror.':'Practise finger positions before watching a local signer. These shapes are movement exercises only.'}</T>
        <View style={{alignItems:'center'}}>
          <Demo letter={forms[shape]![0]} shape={forms[shape]![1]} width={Math.min(390,Math.max(120,narrow ? content-90 : half-60))} height={260} tight={narrow} mirror={lefty}/>
        </View>
        {numbers && <T>{forms[shape]![2]}</T>}
        <Row>{forms.map(([number,form],i)=><Button key={number} selected={shape===i} label={numbers?number:['Point','V shape','Three fingers','Four fingers'][i]!} onPress={()=>pickShape(i)}/>)}</Row>
        {numbers && <Button icon="book" label={library==='isl'?'ISLRTC number chart':'Japanese number signs'} onPress={()=>void Linking.openURL(library==='isl'?'https://cdnbbsr.s3waas.gov.in/s3f7e2b2b75b04175610e5a00c1e221ebb/uploads/2025/06/20250602595994688.pdf':'https://www.degruyterbrill.com/document/doi/10.1515/9781501503429-009/pdf')}/>}
        {library==='more' && local==='more' && <>
          <T kind="heading">{place}</T>
          <T>Sign languages vary by community. Choose a local signer to see the full movement and facial expression.</T>
          {region==='cn' && <Button label="Chinese Sign Language with Xiaorong" icon="play" onPress={()=>void Linking.openURL('https://www.youtube.com/watch?v=ShjI5ob0G3I')}/>}
          <Button label="Find local video lessons" icon="search" onPress={()=>void Linking.openURL('https://www.youtube.com/results?search_query='+encodeURIComponent(place+' Deaf teacher beginner greetings '+castFor(app.lang)[2]))}/>
        </>}
        {library==='isl' ? <>
          <T kind="heading">Indian Sign Language</T>
          <T>Watch a lesson, then try it in the mirror.</T>
          <Row>{[['Greetings','U66xltPxeGw'],['Number story','sNW9dXNy2vU']].map(([name,id])=><Button key={id} icon="play" label={name!} selected={clip===id} onPress={()=>Platform.OS==='web'?pickClip(id!):void Linking.openURL('https://www.youtube.com/watch?v='+id)} />)}</Row>
          {!!clip && Platform.OS==='web' && <>
            <iframe title="ISL lesson" width="100%" style={{border:0,aspectRatio:'16/9',maxHeight:'45vh',borderRadius:14}} src={'https://www.youtube-nocookie.com/embed/'+clip} allowFullScreen />
            <Button label="Open on YouTube" onPress={()=>void Linking.openURL('https://www.youtube.com/watch?v='+clip)} />
          </>}
          <Button label="ISL dictionary" icon="book" onPress={()=>void Linking.openURL('https://islrtc.nic.in/isl-dictionary/')} />
          <T kind="small">ISLRTC · Department of Empowerment of Persons with Disabilities, Ministry of Social Justice and Empowerment, Government of India</T>
        </> : sources.map(([name,url])=><Button key={name} label={name!} icon="book" onPress={()=>void Linking.openURL(url!)} />)}
      </Card>
      <Card style={{flex: 1, minWidth: 0}}>
        <T kind="heading">Practice mirror</T>
        {signCamera ? live ? <><SignCamera onClose={()=>setLive(false)} onHands={hands=>detected(hands.length)} /><T>{count===0?'Show your hands':count===1?'One hand visible':'Both hands visible'}</T></> : <Button label="Use the camera" kind="primary" icon="camera" onPress={()=>setLive(true)} /> : <T>The camera practice mirror is available in the browser version.</T>}
        <T kind="small">The mirror traces your hands on this device. Only the ASL exercises score signs.</T>
      </Card>
    </View> : <>
    {!hand ? <Card tone="aqua"><T kind="heading">Which hand are you comfortable practising with?</T><T kind="small">The demo and the camera check follow your choice.</T>
      <Row><Button kind="primary" label="Right hand" onPress={() => choose('right')} /><Button kind="primary" label="Left hand" onPress={() => choose('left')} /></Row></Card>
      : <Row><T kind="small">Practising with your {hand} hand.</T><Button kind="plain" icon="repeat" label={`Use my ${lefty ? 'right' : 'left'} hand`} onPress={() => choose(lefty ? 'right' : 'left')} /></Row>}
    <Row><T kind="small">ASL · {finished} of {all.length}</T><Button icon="shuffle" label={'Practice · ' + suggestion.en} onPress={() => { fresh(); setTab('phrases'); setScene(suggestion.scene); setSignId(suggestion.id); show() }} /></Row>
    <Tabs label="Signs" tabs={[['letters','Letters'],['phrases','Phrases']] as const} open={tab} onOpen={t => { fresh(); setTab(t) }} />
    {sign ? <Tabs label="Sign topics" tabs={SCENE_IDS.map(s => [s,SCENES[s]] as const)} open={scene} onOpen={s => { fresh(); setScene(s); setSignId(SIGNS.find(x => x.scene === s)!.id) }} />
      : <Field label="Spell a word or your name" value={word} maxLength={16} autoCorrect={false} onChangeText={w => { setWord(w); setAt(0); fresh() }} />}
    {spelling && <Row>{[...spelled].map((l, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Letter ${i + 1}, ${l}`} accessibilityState={{ selected: i === at }} onPress={() => { setAt(i); fresh() }}
      style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: i === at ? c.ink : i < at ? c.tint : c.card }}><T kind="strong" color={i === at ? c.bg : i < at ? c.accent : c.ink}>{l}</T></Pressable>)}</Row>}
    <View ref={stand} style={{ flexDirection: narrow && live ? 'column' : 'row', gap: narrow ? 10 : 28, alignItems: 'stretch' }}>
      <Card style={panel}>
        <Row style={{ justifyContent: 'space-between', minHeight: 46, flexWrap: 'nowrap' }}><T kind={narrow && name.length > 1 ? 'heading' : 'title'} style={{ flexShrink: 1 }}>{name}</T>{narrow ? !done && <IconButton icon="arrow-right" label="Next" onPress={next} /> : <Button kind={right ? 'primary' : undefined} icon="arrow-right" label="Next" disabled={done} onPress={next} />}</Row>
        <Demo sign={sign} letter={letter} width={inner} height={stage} mirror={live !== lefty} tight={narrow} />
        {!narrow && words}
      </Card>
      <Card style={panel}>
        <Row style={{ justifyContent: 'space-between', minHeight: 46, flexWrap: 'nowrap' }}><T kind={narrow ? 'strong' : 'heading'} style={{ flexShrink: 1 }}>Your turn</T><Ring value={check.fill} done={right || (!live && (checked || mine))} /></Row>
        {done ? <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
          <Creature id={app.data.profile.animal || 'myna'} size={narrow ? 110 : 180} call={cheer} />
          <T center>You reached the end of {spelled}.</T><Button icon="rotate-ccw" label="Spell it again" onPress={() => { setAt(0); fresh() }} />
        </View> : <>
          {live ? <SignCamera box={{ width: inner, height: narrow ? 260 : Math.max(stage,inner*.75) }} onHands={check.look} onClose={() => { setLive(false); fresh() }} />
            : <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
              <Creature id={app.data.profile.animal || 'myna'} size={narrow ? 104 : 170} call={cheer} />
              {right ? <T center color={c.muted}>You practised {name}.</T> : !narrow && camera}
              <Row style={{ justifyContent: 'center' }}>
                {signCamera && <Button kind="primary" icon="camera" label={narrow ? 'Camera' : 'Use the camera'} onPress={() => { fresh(); setLive(true) }} />}
                <Button icon="check" label={mine ? 'Marked as done' : narrow ? 'I did it' : 'I made this sign'} disabled={mine} onPress={() => { save(own(id)); setRight(true); setCheer(n => n + 1); if (app.data.sound) play('right') }} />
              </Row>
            </View>}
          {!narrow && live && coach}
        </>}
      </Card>
    </View>
    {narrow && <Card style={{ gap: 10 }}>{live && !done && coach}{words}{!live && !done && camera}</Card>}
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
