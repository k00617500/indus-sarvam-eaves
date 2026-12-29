import { nameOf } from '../../src/core/languages'
import { useEffect,useRef,useState } from 'react'
import { Pressable,ScrollView,View } from 'react-native'
import { homeCode } from '../../src/content/episodes'
import { LANGUAGES,type Lang } from '../../src/core/places'
import { passages,alignedPairs,type Passage } from '../../src/core/reading'
import { Button,Card,Check,Columns,Field,Note,Row,Screen,T } from '../../src/design/ui'
import { useTheme } from '../../src/design/theme'
import { ReadingInput,type InputProps } from '../../src/features/ReadingInput'
import { player,playTrack,usePlayer,useShown } from '../../src/features/tracks'
import { speechOf } from '../../src/features/useSay'
import { loadItem,saveItem,dropItem } from '../../src/platform/storage'
import { convert } from '../../src/providers/sarvam'
import { useApp } from '../../src/state'

type Reading={name:string;lines:Passage[];date:number}
export default function ReadAloud(){
  const {data:{profile},lang}=useApp()
  const home=homeCode(profile.native,lang,profile.also) as Lang
  return <Screen title="Read Aloud" width={1120}>
    <Reader key={home+':'+lang} home={home} target={lang}/>
  </Screen>
}

function Lines({lines,at,play,translated=false}:{lines:Passage[];at:number;play:(i:number)=>void;translated?:boolean}){
  const c=useTheme(),scroll=useRef<React.ComponentRef<typeof ScrollView>>(null),positions=useRef<number[]>([])
  const height=translated?380:220
  useEffect(()=>scroll.current?.scrollTo({y:Math.max(0,(positions.current[at]??0)-height*.25),animated:false}),[at,lines])
  return <ScrollView ref={scroll} nestedScrollEnabled style={{height,flexGrow:0}} contentContainerStyle={{paddingBottom:70,gap:4}}>
    {lines.map((line,i)=><Pressable key={i} accessibilityRole="button" accessibilityState={{selected:i===at}}
      onLayout={e=>{positions.current[i]=e.nativeEvent.layout.y}} onPress={()=>play(i)}
      style={{padding:12,borderRadius:12,backgroundColor:i===at?(translated?'#ffffff19':c.card):'transparent'}}>
      {translated?<><T literal kind="strong" color={i===at?'#fff':'#ffc6bb'} style={{fontSize:24,lineHeight:32}}>{line.spoken}</T>
        <T literal kind="small" color="#ffe0dc" style={{marginTop:6}}>{line.subtitle}</T></>:
        <T literal color={i===at?c.accent:c.muted}>{line.source}</T>}
    </Pressable>)}
  </ScrollView>
}

function Reader({home,target}:{home:Lang;target:Lang}){
  const [text,write]=useState(''),[status,tell]=useState(''),[error,warn]=useState('')
  const [doc,open]=useState<Reading>(),[recent,list]=useState<Reading[]>([])
  const [remember,keep]=useState(true),[at,move]=useState(0)
  const job=useRef<AbortController|null>(null),track=useRef('')
  const now=usePlayer(),own=!!track.current && now.track?.id===track.current
  const key='readings:'+home+':'+target
  const lines=doc?.lines??[]
  useShown(own?track.current:'')
  function stop(){
    job.current?.abort()
    if(track.current)player.stop(track.current)
    track.current=''
  }
  useEffect(()=>{
    let active=true
    void loadItem(key).then(raw=>{
      if(active && raw){
        const data=JSON.parse(raw)
        if(Array.isArray(data))list(data.filter(d=>d?.name && Array.isArray(d.lines)&&d.lines.length))
      }
    }).catch(()=>warn('Recent uploads could not be opened.'))
    return ()=>{active=false;stop()}
  },[key])
  function save(next:Reading[]){
    list(next)
    void (next.length?saveItem(key,JSON.stringify(next)):dropItem(key)).catch(()=>warn('Could not update recent uploads on this device.'))
  }
  function select(d?:Reading){
    stop();open(d);move(0);warn('');tell('')
  }
  const submit:InputProps['submit']=async(name,read)=>{
    stop()
    const controller=new AbortController(),signal=controller.signal
    job.current=controller
    warn('');tell('Reading document…')
    try{
      const source=passages(await read(signal,tell))
      if(!source.length)throw Error('No text found. Try a clearer scan.')
      const result:Passage[]=[]
      for(let i=0;i<source.length;i+=12){
        if(signal.aborted)return
        const group=source.slice(i,i+12)
        tell('Translating '+(i+1)+'–'+(i+group.length)+' of '+source.length+'…')
        const response=await convert({mode:'Reading',from:home,to:target,input:JSON.stringify(group.map(l=>l.source))},signal)
        const pairs=alignedPairs(JSON.parse(response.text),group.length)
        group.forEach((line,j)=>result.push({...line,...pairs[j]!}))
      }
      if(signal.aborted)return
      const reading={name,lines:result,date:Date.now()}
      open(reading);move(0);write('')
      if(remember)save([reading,...recent].slice(0,6))
    }catch(e){if(!signal.aborted)warn(e instanceof Error?e.message:'Could not read this file.')}
    finally{if(job.current===controller)tell('')}
  }
  function play(i:number){
    if(!lines[i])return
    if(now.loop)player.loop()
    const audio=speechOf(lines[i].spoken,target,false,undefined,false,true)
    track.current='reading|'+doc?.date+'|'+i
    move(i)
    void playTrack({...audio,id:track.current})
  }
  useEffect(()=>{
    if(own && now.state==='ended' && at+1<lines.length)play(at+1)
  },[own,now.state,at,lines.length])
  useEffect(()=>{
    if(own && now.state==='playing' && lines[at+1])
      void speechOf(lines[at+1]!.spoken,target,false,undefined,false,true).load().catch(()=>{})
  },[own,now.state,at,lines,target])
  const playing=own && now.state==='playing',loading=own && now.state==='loading'
  return <Columns side={<Card style={{backgroundColor:'#71151b',borderColor:'#ac4648',flexGrow:1}}>
    <T kind="heading" color="#fff">Read Aloud transcription</T>
    <T kind="small" color="#ffd1c7">{LANGUAGES[target]} · {home==='tl'?'Filipino':nameOf(home)} subtitles</T>
    {doc?<><Row>
      <Button label="Previous" icon="chevron-left" disabled={!at} onPress={()=>play(at-1)}/>
      <Button kind="primary" label={loading?'Cancel loading':playing?'Pause':'Play'} icon={loading?'x':playing?'pause':'play'}
        onPress={()=>{if(loading){player.stop(track.current);track.current=''}else if(own && (playing||now.state==='paused'))player.toggle();else play(own && now.state==='ended'?0:at)}}/>
      <Button label="Next" icon="chevron-right" disabled={at+1>=lines.length} onPress={()=>play(at+1)}/>
    </Row>
    <T kind="small" color="#ffe0dc">Page {lines[at]?.page} · Line {at+1} of {lines.length} {own && now.note}</T>
    <Lines lines={lines} at={at} play={play} translated/>
    {own && !!now.error && <T color="#fff">{now.error}</T>}</>:
    <View style={{minHeight:200,flexGrow:1,justifyContent:'center',paddingVertical:24}}>
      <T kind="strong" color="#ffc6bb" style={{fontSize:20,lineHeight:28}}>{status||'Follow along as you listen.'}</T>
      <T color="#ffded4">Each line appears with its translation.</T>
    </View>}
  </Card>}>
    <Card>
      <T kind="heading">Uploads</T>
      {doc?<><T literal kind="strong">{doc.name}</T>
        <Lines lines={lines} at={at} play={play}/>
        <Button label="New reading" icon="plus" onPress={()=>select()}/></>:status?
        <><Button label="Cancel" onPress={()=>{stop();tell('')}}/></>:
        <>
          <Field multiline label="Paste text" value={text} onChangeText={write} placeholder="Paste a passage here…"/>
          <Button kind="primary" label="Prepare text" icon="file-text" disabled={!text.trim()} onPress={()=>submit('Pasted text',async()=>[text])}/>
          <T kind="small">Text and scans are processed online. Audio uses your reading voice where available.</T>
          <Check label="Keep recent readings on this device" checked={remember} onPress={()=>keep(!remember)}/>
          <ReadingInput submit={submit} warn={warn}/>
        </>}
      <Note text={error} bad/>
    </Card>
    {!status && <Card>
      <T kind="heading">Recent uploads</T>
      {!recent.length && <T kind="small">Saved readings for this language pair will appear here.</T>}
      {recent.map(r=><Button key={r.date} icon="file-text" selected={doc?.date===r.date} label={r.name+' · '+new Date(r.date).toLocaleString()} onPress={()=>select(r)}/>)}
      {!!recent.length && <Button label="Clear history" icon="trash-2" kind="plain" onPress={()=>save([])}/>}
    </Card>}
  </Columns>
}
