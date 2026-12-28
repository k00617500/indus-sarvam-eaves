import { homeCode } from '../content/episodes'
import { useEffect, useRef, useState } from 'react'
import { PHRASES, SCENES, type Scene } from '../content/phrases'
import { curriculum, meaningFor } from '../core/curriculum'
import { dice } from '../core/ladder'
import { Button, Card, Field, Note, Row, T } from '../design/ui'
import { examples, SarvamError } from '../providers/sarvam'
import { useApp } from '../state'
import { useSay } from './useSay'
import { plain } from '../core/ladder'

type Line = { native: string; roman: string; meaning: string; id: string }
export function LevelPractice({ scene, list }: { scene: Scene; list?: boolean }) {
  const app = useApp(), { say, error } = useSay()
  const { level, round } = curriculum(app.data,app.lang)
  const meaning = meaningFor(app.data,app.lang)
  const [batch, setBatch] = useState<Line[]>([]), [at,setAt] = useState(0)
  const [message, tell] = useState(''), [busy, wait] = useState(false), [answer, setAnswer] = useState('')
  const [feedback, mark] = useState('')
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
  const [seed, reseed] = useState(()=>Math.floor(Math.random()*1e9))
  const draw = dice(seed)
  const candidates = PHRASES.filter(p => p.scene === scene && app.said(p)).map(p=>({p,r:draw()})).sort((a,b)=>a.r-b.r).map(({p})=>p)
    .slice(0,4).map(p => ({ ...app.said(p)!, id:p.id, meaning:meaning(p) }))
  const lines = batch.length ? batch : candidates
  const [avoid,exclude]=useState('')
  if(!batch.length && lines.length>1 && lines[0]?.id===avoid)lines.push(lines.shift()!)
  const current = lines[at]
  const more = async () => {
    wait(true); tell('')
    abort.current = new AbortController()
    try {
      const { lines } = await examples(app.lang, level, scene, abort.current.signal, homeCode(app.data.profile.native, app.lang,app.data.profile.also))
      setBatch(lines.map((line,i) => ({ ...line, id: 'example-' + scene + '-' + level + '-' + round + '-' + i + '-' + line.native.slice(0,36) })))
      setAt(0); mark(''); setAnswer('')
    } catch (e) { if (!abort.current.signal.aborted) tell('Could not prepare new examples. Your current practice is still available. ' + (e instanceof SarvamError && e.status !== 502 ? e.message : 'Try again shortly.')) }
    finally { wait(false) }
  }
  const check = (v: string) => {
    if (!current || feedback) return
    const ok = plain(v) === plain(level > 30 ? current.native : current.meaning)
    setBatch(lines)
    mark((ok ? '✓ ' : '✗ ') + current.native + ' · ' + current.meaning)
    app.practice(current.id, level > 30 ? 'produce' : 'recognise', ok, scene)
  }
  const rand = dice(seed + level * 8179 + at * 2719 + round)
  return <Card>
    <T kind="heading">Level {level} · {SCENES[scene]}</T>
    {list ? lines.map(l => <Button key={l.id} icon="volume-2" label={l.native + ' · ' + l.meaning} onPress={() => say(l.native,app.lang)} />) :
      current && <>
        <Row><T literal kind="strong">{level > 30 ? current.meaning : level > 10 ? 'Listen and choose.' : current.native}</T>
          <Button label="Hear" icon="volume-2" onPress={() => say(current.native, app.lang)} /></Row>
        {feedback ? <><T>{feedback}</T><Button label="Next" onPress={() => {
          mark(''); setAnswer('')
          if (at+1 === lines.length) { setAt(0); exclude(current?.id??""); reseed(Math.floor(Math.random()*1e9)); setBatch([]) } else setAt(at+1)
        }} /></> : level > 30 ? <>
          <Field label="Type from memory." value={answer} onChangeText={setAnswer} />
          <Button label="Check" disabled={!answer.trim()} onPress={() => check(answer)} /></> :
          <Row>{lines.map(l => ({ ...l, r:rand() })).sort((a,b) => a.r-b.r).map(l => <Button key={l.id} label={l.meaning} onPress={() => check(l.meaning)} />)}</Row>}
      </>}
    <Button label="Shuffle practice" icon="shuffle" disabled={busy} onPress={()=>{exclude(current?.id??""); reseed(Math.floor(Math.random()*1e9)); setBatch([]);setAt(0);mark("");setAnswer("")}}/>
    <Button label={busy ? 'Preparing…' : 'New examples'} icon="shuffle" disabled={busy} onPress={()=>void more()} />
    <Note text={message || error} bad />
  </Card>
}
