import { useState, useEffect, useRef } from 'react'
import { episodes, homeCode } from '../content/episodes'
import { curriculum } from '../core/curriculum'
import { Button, Card, Row, T, Note } from '../design/ui'
import { useApp } from '../state'
import { episode } from '../providers/sarvam'
import { player, usePlayer, playTrack } from './tracks'
import { speechOf } from './useSay'
import { LANGUAGES, type Lang } from '../core/places'

export function Playbooks(){
  const app=useApp(), now=usePlayer()
  const home=homeCode(app.data.profile.native,app.lang)
  const level=curriculum(app.data,app.lang).level
  const band=['A1','A2','B1','B2','C1'][Math.floor((level-1)/10)]!
  const [open,toggle]=useState(false), [index,select]=useState(0)
  const [lines,set]=useState<string[]>([]), [at,move]=useState(0)
  const [busy,wait]=useState(false), [error,warn]=useState('')
  const request=useRef<AbortController|null>(null)
  const id=useRef('')
  const topic=episodes[index]!
  const stop=()=>{request.current?.abort();if(id.current)player.stop(id.current);id.current=''}
  useEffect(()=>stop,[])
  function play(i:number, turns=lines){
    const track=speechOf(turns[i]!,home,true,i%2?'kabir':'priya')
    id.current=track.id;move(i);void playTrack(track)
  }
  useEffect(()=>{
    if(now.track?.id===id.current && now.state==='ended' && at+1<lines.length)play(at+1)
  },[now.state,now.track,at,lines])
  async function start(){
    const job=new AbortController()
    request.current=job;wait(true);warn('')
    try {
      const {turns}=await episode(app.lang,home,band,topic,job.signal)
      if(!job.signal.aborted){set(turns);play(0,turns)}
    }catch(e){if(!job.signal.aborted)warn(e instanceof Error?e.message:'Try again')}
    finally{wait(false)}
  }
  if(!open)return <Row><Button label="Audio lessons" icon="headphones" onPress={()=>toggle(true)} /></Row>
  return <Card>
    <Row><T kind="heading">Audio lessons</T><Button label="Close" onPress={()=>{stop();toggle(false)}} /></Row>
    <T kind="small">{LANGUAGES[home as Lang]} → {LANGUAGES[app.lang]} · {band} · about 7 minutes · generated on demand</T>
    <T kind="heading">{index+1}. {topic}</T>
    <Row>
      {!lines.length?<Button kind="primary" disabled={busy} label={busy?'Writing episode…':'Play episode'} onPress={()=>void start()} />:
      <><Button label="Previous" disabled={!at} onPress={()=>play(at-1)} />
      <Button kind="primary" label={now.track?.id===id.current && now.state==='playing'?'Pause':'Play'} onPress={()=>now.track?.id===id.current && now.state!=='ended'?player.toggle():play(at)} />
      <Button label="Next" disabled={at+1>=lines.length} onPress={()=>play(at+1)} /></>}
    </Row>
    {!!lines.length && <><T kind="small">{at%2?'Kabir':'Priya'} · {at+1} / {lines.length}</T><T>{lines[at]}</T></>}
    <Note bad text={error || (now.track?.id===id.current?now.error:'')} />
    <Row>{episodes.map((v,i)=><Button key={v} selected={i===index} disabled={busy} label={v} onPress={()=>{stop();select(i);move(0);set([]);warn('')}} />)}</Row>
  </Card>
}
