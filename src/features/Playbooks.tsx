import { nameOf } from '../core/languages'
import { Animated, Easing, Image, View } from 'react-native'
import { SvgXml } from 'react-native-svg'
import { coverTile, coverSheet, episodeColors } from '../content/covers'
import { coverArt } from '../content/coverArt'
import { builtIn, type Script } from '../content/episodeText'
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

function Album({playing,lang,index,size=76}:{playing:boolean;lang:string;index:number;size?:number}){
  const turn=useRef(new Animated.Value(0)).current
  const reduced=useReducedMotion()
  useEffect(()=>{
    if(!playing||reduced)return
    const spin=Animated.loop(Animated.timing(turn,{toValue:1,duration:12000,easing:Easing.linear,useNativeDriver:true,isInteraction:false}))
    spin.start()
    return ()=>{spin.stop();turn.setValue(0)}
  },[playing,reduced,turn])
  const tile=coverTile(lang)
  return <Animated.View accessible={false} style={{width:size,height:size,borderRadius:Math.round(size*.22),overflow:'hidden',transform:[{rotate:turn.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']})}]}}>
    <Image source={coverSheet(lang)?require('../../public/podcast-cultures-2.png'):require('../../public/podcast-cultures.png')} resizeMode="stretch" style={{position:'absolute',width:size*3,height:size*2,left:-(tile%3)*size,top:-Math.floor(tile/3)*size}} />
    <View style={{position:'absolute',left:size*.14,top:size*.14,width:size*.72,height:size*.72,borderRadius:size*.36,alignItems:'center',justifyContent:'center',backgroundColor:episodeColors[index%episodeColors.length]}}><SvgXml xml={coverArt(index)} width={size*.6} height={size*.6} /></View>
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
  const languages=useRef<string[]>([]), meanings=useRef<string[]|undefined>(undefined)
  const id=useRef('')
  const topic=episodes[index]!
  const next=useRef<ReturnType<typeof speechOf>|null>(null)
  const playing=now.track?.id===id.current && now.state==='playing'
  const make=(i:number,text:string)=>speechOf(text,languages.current[i]??home,true,hostVoice(i%2?app.lang:home,i),!!(i%2),false,meanings.current?{k:'e',i:index,n:i}:undefined)
  useEffect(()=>{
    if(!playing||!lines[at+1])return
    const track=make(at+1,lines[at+1]!)
    if(next.current?.id===track.id)return
    const ready=track.load().catch(()=>null)
    next.current={...track,load:async()=>await ready??track.load()}
  },[playing,at,lines])
  const stop=()=>{next.current=null;request.current?.abort();if(id.current)player.stop(id.current);id.current=''}
  useEffect(()=>{move(0);set([]);wait(false);warn('');void prepare();return stop},[home,app.lang,band,index])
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
  async function prepare(){
    const job=new AbortController()
    request.current=job;wait(true);warn('')
    try {
      const write=()=>episode(app.lang,home,band,topic,job.signal)
      const {turns,languages:codes,meanings:said}:Script=await builtIn(home,app.lang,index).catch(()=>undefined) ?? await write().catch(e=>{if(job.signal.aborted)throw e;return write()})
      if(!job.signal.aborted){languages.current=codes;meanings.current=said;set(turns);const track=make(0,turns[0]!);const ready=track.load().catch(()=>null);next.current={...track,load:async()=>await ready??track.load()}}
    }catch(e){if(!job.signal.aborted)warn(e instanceof Error?e.message:'Try again')}
    finally{if(request.current===job)wait(false)}
  }
  return <Card>
    <Row><Album playing={playing} lang={app.lang} index={index}/><T kind="heading">Episodes</T><T>{hostsFor(home,app.lang).slice(0,2).join(' & ')} · {hostsFor(home,app.lang)[2]}</T></Row>
    <T kind="small">{home==='tl'?'Filipino':nameOf(home)} → {LANGUAGES[app.lang]}</T>
    <T kind="heading">{index+1}. {localTitle(topic,app.lang)}</T>
    <Row>
      {!lines.length?<Button kind="primary" label={busy?'Cancel loading':'Try again'} onPress={()=>busy?(stop(),wait(false)):void prepare()} />:
      <><Button label="Previous" disabled={!at} onPress={()=>play(at-1)} />
      <Button kind="primary" label={now.track?.id===id.current && now.state==='playing'?'Pause':'Play'} onPress={()=>now.track?.id===id.current && now.state!=='ended'?player.toggle():play(at)} />
      <Button label="Next" disabled={at+1>=lines.length} onPress={()=>play(at+1)} /></>}
    </Row>
    {!!lines.length && <><T kind="small">{hostsFor(home,app.lang)[at%2]} · {at+1} / {lines.length}</T><T>{lines[at]}</T>{at%2===1 && meanings.current && <T kind="small">{meanings.current[at]}</T>}</>}
    <Note bad text={error || (now.track?.id===id.current?now.error:'')} />
    <View style={{gap:8}}>{episodes.map((v,i)=><Row key={v}><Album playing={false} lang={app.lang} index={i} size={44}/><Button selected={i===index} label={localTitle(v,app.lang)} style={{flex:1}} onPress={()=>{if(i!==index){stop();select(i);move(0);set([]);warn('')}}} /></Row>)}</View>
  </Card>
}
