import { nameOf } from '../core/languages'
import { Glyph } from '../design/Glyph'
import { hostsFor, localTitle, hostVoice } from '../content/cast'
import { Flag } from '../design/Flag'
import { coverTile, coverSheet, episodeColors } from '../content/covers'
import { coverArt } from '../content/coverArt'
import { builtIn, type Script } from '../content/episodeText'
import { memo, useEffect, useRef, useState } from 'react'
import { episodes, homeCode, summaries } from '../content/episodes'
import { curriculum } from '../core/curriculum'
import { LANGUAGES } from '../core/places'
import { useApp } from '../state'
import { episode } from '../providers/sarvam'
import { player, usePlayer, useShown, playTrack } from './tracks'
import { speechOf } from './useSay'

const scripts = new Map<string,Script>()
const clock = (seconds:number) => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
const Cover=memo(function Cover({i,lang}:{i:number;lang:string}) {
  const tile = coverTile(lang)
  const base = process.env.EXPO_BASE_URL || ''
  return <span aria-hidden className="sleeve cultureCover" style={{
    backgroundImage: `linear-gradient(170deg,transparent 20%,${episodeColors[i % episodeColors.length]}e6 82%), url("${base}/podcast-cultures${coverSheet(lang) ? '-2' : ''}.png")`,
    backgroundSize: '100% 100%, 300% 200%',
    backgroundPosition: `0 0, ${(tile % 3) * 50}% ${Math.floor(tile / 3) * 100}%`,
    '--episode-turn': `${(i % 5 - 2) * 2}deg`,
  } as React.CSSProperties}><span className="episodeArt" style={{background:episodeColors[i % episodeColors.length]}} dangerouslySetInnerHTML={{__html:coverArt(i)}} /></span>
})

export function Playbooks(){
  const app=useApp(), now=usePlayer()
  const home=homeCode(app.data.profile.native,app.lang,app.data.profile.also)
  const [first,second,city]=hostsFor(home,app.lang)
  const level=curriculum(app.data,app.lang).level
  const band=['A1','A2','B1','B2','C1'][Math.floor((level-1)/10)]!
  const [index,select]=useState(0), [query,search]=useState('')
  const [at,move]=useState(0), [view,show]=useState('Transcript')
  const [busy,wait]=useState(false), [error,warn]=useState('')
  const [,refresh]=useState(0)
  const [buffering,buffer]=useState('')
  const request=useRef<AbortController|null>(null), id=useRef('')
  const list=useRef<HTMLDivElement>(null), panel=useRef<HTMLElement>(null)
  const topic=episodes[index]!, key=[home,app.lang,band,topic].join('|')
  const script=scripts.get(key)
  const lines=script?.turns ?? [], ready=!!script?.meanings
  const nextTrack=useRef<ReturnType<typeof speechOf>|null>(null)
  const [durations,measure]=useState<number[]>([])
  const own=now.track?.id===id.current, playing=own && now.state==='playing'
  const loading=busy || (own && !!buffering) || (own && now.state==='loading')
  useShown(id.current)
  function stop(){
    request.current?.abort()
    nextTrack.current=null
    if(id.current)player.stop(id.current)
    id.current=''
  }
  useEffect(()=>{
    move(0);measure([]);wait(false);buffer('');warn('')
    if(!scripts.has(key)) void prepare()
    return stop
  },[key])
  function makeTrack(i:number,text:string){
    const lang=scripts.get(key)?.languages[i]??home
    const track=speechOf(text,lang,true,hostVoice(i%2?app.lang:home,i),!!(i%2),false,scripts.get(key)?.meanings?{k:'e',i:index,n:i}:undefined)
    return {...track,id:'episode|'+key+'|'+i+'|'+track.id}
  }
  function prefetch(i:number, turns:string[]){
    if (!turns[i]) return
    const track=makeTrack(i,turns[i]!)
    if(nextTrack.current?.id===track.id)return
    const ready=track.load().catch(()=>null)
    nextTrack.current={...track,load:async()=>await ready??track.load()}
  }
  useEffect(()=>{
    if(!playing || !lines[at+1])return
    prefetch(at+1,lines)
  },[playing,at,key])
  function play(i:number, turns=lines, offset=0){
    if(!turns[i])return
    const fresh=makeTrack(i,turns[i])
    const track=nextTrack.current?.id===fresh.id?nextTrack.current:fresh
    nextTrack.current=null
    if(now.loop)player.loop()
    id.current=track.id
    buffer(track.id);move(i)
    void playTrack(track).then(()=>{
      if(id.current!==track.id)return
      buffer('')
      if(offset)player.seek(offset)
    })
  }
  useEffect(()=>{
    if(!own)return
    if(now.duration)measure(old=>{const next=old.slice();next[at]=now.duration;return next})
    if(now.state==='ended' && at+1<lines.length)play(at+1)
  },[now.state,now.duration,own,at])
  useEffect(()=>{
    const box=list.current, row=box?.children[at] as HTMLElement|undefined
    if(box && row)box.scrollTop=row.offsetTop-32
  },[at,view,index])
  async function prepare(){
    const job=new AbortController()
    request.current=job;wait(true);warn('')
    try{
      const write=()=>episode(app.lang,home,band,topic,job.signal)
      // Most languages have a script in the app already. The rest are written online, with a second try before anyone sees an error.
      const result:Script=await builtIn(home,app.lang,index).catch(()=>undefined) ?? await write().catch(e=>{if(job.signal.aborted)throw e;return write()})
      if(!job.signal.aborted){scripts.set(key,result);refresh(n=>n+1);prefetch(0,result.turns)}
    }catch(e){
      if(job.signal.aborted)return
      warn(`This episode could not be written in ${nameOf(app.lang)} just now. ${e instanceof Error?e.message:''}`)
    }
    finally{if(request.current===job)wait(false)}
  }
  function start(){
    if(!lines.length){void prepare();return}
    if(own && now.state==='error')play(at)
    else if(own && now.state!=='ended')player.toggle()
    else play(own?0:at)
  }
  function choose(i:number){
    if(i!==index){
      stop();wait(false);select(i);move(0);measure([]);warn('');show('Transcript')
    }
    if(panel.current && panel.current.getBoundingClientRect().top<150)panel.current.scrollIntoView({block:'start'})
    panel.current?.focus({preventScroll:true})
  }
  // Unplayed turns have no audio metadata until synthesized.
  const lengths=lines.map((line,i)=>durations[i] || Math.max(2,line.length/(script?.languages[i]==='zh'?4:13)))
  const sum=(n:number)=>lengths.slice(0,n).reduce((a,b)=>a+b,0)
  const elapsed=sum(at)+(own?now.time:0), total=sum(lines.length)
  function seek(t:number){
    let i=0
    while(i<lines.length-1 && t>=lengths[i]!){t-=lengths[i++]!}
    if(i===at && own && now.timed && now.state!=='ended')player.seek(t)
    else play(i,lines,t)
  }
  const matches=episodes.map((title,i)=>({title:localTitle(title,app.lang),i})).filter(({title,i})=>(title+' '+summaries[i]).toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="pod" data-playing={playing} style={{'--locale-hue':(city.charCodeAt(0)*31+city.charCodeAt(1))%360+'deg'} as React.CSSProperties}>
    <div className="podGrid">
      <section ref={panel} tabIndex={-1} data-started={!!lines.length} aria-label="Episode player" className="deck">
        <header key={index}>
          <div className="constellation" aria-hidden>
            {Array.from({length:6},(_,j)=><span className="coverDot" key={j} style={{transform:'rotate('+j*60+'deg) translateX(65px)'}} />)}
            <Cover lang={app.lang} i={index}/>
          </div>
          <small>EPISODE {String(index+1).padStart(2,'0')} · {ready?'EVERYDAY':band}</small>
          <h2>{localTitle(topic,app.lang)}</h2>
          <div className="cohosts"><Flag code={home}/>{first} &amp; {second}<Flag code={app.lang}/> · {city}</div>
        </header>
        <div className="transport">
          <button aria-label={`Playback speed, ${now.rate}`} onClick={()=>player.rate(now.rate >= 2 ? .75 : now.rate+.25)}><b>{now.rate}×</b><small>speed</small></button>
          <button disabled={!index} aria-label="Previous episode" onClick={()=>choose(index-1)}><Glyph name="chevron-left" color="white" size={20}/></button>
          <button disabled={!lines.length||loading} aria-label="Back 15 seconds" onClick={()=>seek(Math.max(0,elapsed-15))}><Glyph name="rotate-ccw" color="white" size={18}/><small>15 s back</small></button>
          <button className="listen" aria-label={loading?'Cancel loading':playing?'Pause':'Play episode'} onClick={()=>{if(loading){stop();wait(false);buffer('')}else void start()}}><Glyph name={loading?'x':playing?'pause':'play'} size={26} color="#111"/></button>
          <button disabled={!lines.length||loading} aria-label="Forward 15 seconds" onClick={()=>seek(Math.min(total-1,elapsed+15))}><Glyph name="rotate-cw" color="white" size={18}/><small>15 s on</small></button>
          <button disabled={index===episodes.length-1} aria-label="Next episode" onClick={()=>choose(index+1)}><Glyph name="chevron-right" color="white" size={20}/></button>
        </div>
        {loading && <div className="ember" role="status">{busy?'Writing your episode':'Preparing audio'}</div>}
        {(error||own&&now.error)?<p role="alert">{error||now.error}</p>:null}
        {!lines.length?<p>{summaries[index]}{error?' Press play to try again.':''}</p>:<>
          <div className="timeline">{clock(elapsed)}<input aria-label="Episode position (estimated)" type="range" max={total} step=".1" disabled={loading} value={elapsed} onChange={e=>seek(+e.target.value)}/>≈{clock(total)}</div>
          <small>{at%2?second:first} · {nameOf(script?.languages[at]??'')} · AI voice · Turn {at+1} of {lines.length}</small>
          <nav>{['Summary','Transcript','Chapters'].map(v=><button key={v} aria-pressed={view===v} onClick={()=>show(v)}>{v}</button>)}</nav>
          {view==='Summary'?<p>{summaries[index]}</p>:view==='Chapters'?<div className="script">{lines.map((line,i)=>i%4===0?<button key={i} onClick={()=>play(i)}><small>PART {1+i/4} · ≈{clock(sum(i))}</small>{line.split(/[.!?。？！]/)[0]?.slice(0,100)}</button>:null)}</div>:
          <div ref={list} className="script">{lines.map((line,i)=><button key={i} aria-current={at===i} onClick={()=>play(i)}><small>{i%2?second:first} · ≈{clock(sum(i))}</small><span lang={script?.languages[i]} dir="auto">{line}</span>{i%2===1 && script?.meanings && <em lang={home} dir="auto">{script.meanings[i]}</em>}</button>)}</div>}
        </>}
      </section>
      <section className="catalog">
        <small><Flag code={home}/> {home==='tl'?'Filipino':nameOf(home)} → <Flag code={app.lang}/> {LANGUAGES[app.lang]}</small>
        <h2>Episode library</h2>
        <input type="search" aria-label="Search episodes" placeholder={'Search '+episodes.length+' episodes'} value={query} onChange={e=>search(e.target.value)}/>
        <div className="records">
          {!matches.length && <p>No episodes match your search.</p>}
          {matches.map(({title,i})=><button key={title} aria-pressed={index===i} onClick={()=>choose(i)}>
            <Cover lang={app.lang} i={i}/><span><b>{title}</b><small>{summaries[i]}</small></span>
            {index===i && playing?<span className="bars" aria-label="Playing"><i/><i/><i/></span>:<small>{String(i+1).padStart(2,"0")}</small>}
          </button>)}
        </div>
      </section>
    </div>
  </div>
}
