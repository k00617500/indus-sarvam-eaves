import { nameOf } from '../core/languages'
import { Animated, Easing, View } from 'react-native'
import { useReducedMotion } from '../motion/useReducedMotion'
import { hostsFor, localTitle, hostVoice } from '../content/cast'
import { useState, useEffect, useRef } from 'react'
import { episodes, homeCode } from '../content/episodes'
import { curriculum } from '../core/curriculum'
import { Button, Card, Row, T, Note } from '../design/ui'
import { useApp } from '../state'
import { episode } from '../providers/sarvam'
import { player, usePlayer, playTrack } from './tracks'
import { speechOf } from './useSay'
import { LANGUAGES, type Lang } from '../core/places'

function Album({playing,seed}:{playing:boolean;seed:number}){
  const turn=useRef(new Animated.Value(0)).current
  const reduced=useReducedMotion()
  useEffect(()=>{
    if(!playing||reduced)return
    const spin=Animated.loop(Animated.timing(turn,{toValue:1,duration:12000,easing:Easing.linear,useNativeDriver:true,isInteraction:false}))
    spin.start()
    return ()=>{spin.stop();turn.setValue(0)}
  },[playing,reduced,turn])
  return <Animated.View accessible={false} style={{width:76,height:76,borderRadius:38,backgroundColor:'hsl('+seed+',72%,30%)',alignItems:'center',justifyContent:'center',transform:[{rotate:turn.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']})}]}}>
    {Array.from({length:12},(_,i)=><View key={i} style={{position:'absolute',width:16,height:33,borderTopLeftRadius:16,borderBottomRightRadius:16,backgroundColor:'hsl('+((seed+i*7)%360)+',92%,76%)',transform:[{rotate:i*30+'deg'},{translateY:-16}]}}/>)}
    <View style={{width:19,height:19,borderRadius:10,backgroundColor:'#211239',borderColor:'#fffbdf',borderWidth:4}}/>
  </Animated.View>
}

export function Playbooks(){
  const app=useApp(), now=usePlayer()
  const home=homeCode(app.data.profile.native,app.lang,app.data.profile.also)
  const level=curriculum(app.data,app.lang).level
  const band=['A1','A2','B1','B2','C1'][Math.floor((level-1)/10)]!
  const [index,select]=useState(0)
  const [lines,set]=useState<string[]>([]), [at,move]=useState(0)
  const [busy,wait]=useState(false), [error,warn]=useState('')
  const request=useRef<AbortController|null>(null)
  const languages=useRef<string[]>([])
  const id=useRef('')
  const topic=episodes[index]!
  const next=useRef<ReturnType<typeof speechOf>|null>(null)
  const playing=now.track?.id===id.current && now.state==='playing'
  const make=(i:number,text:string)=>speechOf(text,languages.current[i]??home,true,hostVoice(i%2?app.lang:home,i),!!(i%2))
  useEffect(()=>{
    if(!playing||!lines[at+1])return
    const track=make(at+1,lines[at+1]!)
    if(next.current?.id===track.id)return
    const ready=track.load().catch(()=>null)
    next.current={...track,load:async()=>await ready??track.load()}
  },[playing,at,lines])
  const stop=()=>{next.current=null;request.current?.abort();if(id.current)player.stop(id.current);id.current=''}
  useEffect(()=>{move(0);set([]);wait(false);warn('');return stop},[home,app.lang,band])
  function play(i:number, turns=lines){
    const fresh=make(i,turns[i]!)
    const track=next.current?.id===fresh.id?next.current:fresh
    next.current=null
    if(now.loop)player.loop()
    id.current=track.id;move(i);void playTrack(track)
  }
  useEffect(()=>{
    if(now.track?.id===id.current && now.state==='ended' && at+1<lines.length)play(at+1)
  },[now.state,now.track,at,lines])
  async function start(){
    const job=new AbortController()
    request.current=job;wait(true);warn('')
    try {
      const {turns,languages:codes}=await episode(app.lang,home,band,topic,job.signal)
      if(!job.signal.aborted){languages.current=codes;set(turns);play(0,turns)}
    }catch(e){if(!job.signal.aborted)warn(e instanceof Error?e.message:'Try again')}
    finally{wait(false)}
  }
  return <Card>
    <Row><Album playing={playing} seed={(hostsFor(home,app.lang)[2].charCodeAt(0)*31+index*49)%360}/><T kind="heading">Episodes</T><T>{hostsFor(home,app.lang).slice(0,2).join(' & ')} · {hostsFor(home,app.lang)[2]}</T></Row>
    <T kind="small">{home==='tl'?'Filipino':nameOf(home)} → {LANGUAGES[app.lang]} · {band} · about 7 minutes · generated on demand</T>
    <T kind="heading">{index+1}. {localTitle(topic,app.lang)}</T>
    <Row>
      {!lines.length?<Button kind="primary" disabled={busy} label={busy?'Writing episode…':'Play episode'} onPress={()=>void start()} />:
      <><Button label="Previous" disabled={!at} onPress={()=>play(at-1)} />
      <Button kind="primary" label={now.track?.id===id.current && now.state==='playing'?'Pause':'Play'} onPress={()=>now.track?.id===id.current && now.state!=='ended'?player.toggle():play(at)} />
      <Button label="Next" disabled={at+1>=lines.length} onPress={()=>play(at+1)} /></>}
    </Row>
    {!!lines.length && <><T kind="small">{hostsFor(home,app.lang)[at%2]} · {at+1} / {lines.length}</T><T>{lines[at]}</T></>}
    <Note bad text={error || (now.track?.id===id.current?now.error:'')} />
    <Row>{episodes.map((v,i)=><Button key={v} selected={i===index} disabled={busy} label={localTitle(v,app.lang)} onPress={()=>{stop();select(i);move(0);set([]);warn('')}} />)}</Row>
  </Card>
}
