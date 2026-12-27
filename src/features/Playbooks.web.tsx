import { memo, useEffect, useRef, useState } from 'react'
import { episodes, homeCode, summaries, firstHello } from '../content/episodes'
import { curriculum } from '../core/curriculum'
import { LANGUAGES, type Lang } from '../core/places'
import { useApp } from '../state'
import { episode } from '../providers/sarvam'
import { player, usePlayer, useShown, playTrack } from './tracks'
import { speechOf } from './useSay'

const scripts = new Map<string,string[]>()
const clock = (seconds:number) => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
const Cover=memo(function Cover({i}:{i:number}) {
  return <span aria-hidden className="sleeve" style={{filter:'hue-rotate('+i*49+'deg)'}}>
    {Array.from({length:12},(_,j)=><i key={j} style={{transform:'rotate('+j*30+'deg) translateY(-'+(14+i%5*3)+'%) rotate('+i*17+'deg)'}}/>)}
  </span>
})

export function Playbooks(){
  const app=useApp(), now=usePlayer()
  const home=homeCode(app.data.profile.native,app.lang)
  const level=curriculum(app.data,app.lang).level
  const band=['A1','A2','B1','B2','C1'][Math.floor((level-1)/10)]!
  const [index,select]=useState(0), [query,search]=useState('')
  const [at,move]=useState(0), [view,show]=useState('Transcript')
  const [busy,wait]=useState(false), [error,warn]=useState('')
  const [buffering,buffer]=useState('')
  const request=useRef<AbortController|null>(null), id=useRef('')
  const list=useRef<HTMLDivElement>(null), panel=useRef<HTMLElement>(null)
  const topic=episodes[index]!, key=[home,app.lang,band,topic].join('|')
  const lines=scripts.get(key) ?? []
  const [durations,measure]=useState<number[]>([])
  const own=now.track?.id===id.current, playing=own && now.state==='playing'
  const loading=busy || (own && !!buffering) || (own && now.state==='loading')
  useShown(id.current)
  function stop(){
    request.current?.abort()
    if(id.current)player.stop(id.current)
    id.current=''
  }
  useEffect(()=>stop,[])
  function play(i:number, turns=lines, offset=0){
    if(!turns[i])return
    const track=speechOf(turns[i],home,true,i%2?'kabir':'priya')
    track.id=key+'|'+i+'|'+track.id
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
  async function start(){
    if(lines.length){
      if(own && now.state!=='ended')player.toggle()
      else play(own?0:at)
      return
    }
    const job=new AbortController()
    request.current=job;wait(true);warn('')
    try{
      const {turns}=await episode(app.lang,home,band,topic,job.signal)
      if(!job.signal.aborted){scripts.set(key,turns);play(0,turns)}
    }catch(e){
      if(job.signal.aborted)return
      if(index===0 && home.startsWith('hi') && app.lang==='en'){
        scripts.set(key,firstHello)
        play(0,firstHello)
      }else warn((e instanceof Error?e.message:'Episode unavailable.')+' Press play to retry.')
    }
    finally{if(request.current===job)wait(false)}
  }
  function choose(i:number){
    if(i!==index){
      stop();wait(false);select(i);move(0);measure([]);warn('');show('Transcript')
    }
    panel.current?.scrollIntoView({block:'nearest'})
    panel.current?.focus({preventScroll:true})
  }
  // Unplayed turns have no audio metadata until synthesized.
  const lengths=lines.map((line,i)=>durations[i] || Math.max(2,line.length/13))
  const sum=(n:number)=>lengths.slice(0,n).reduce((a,b)=>a+b,0)
  const elapsed=sum(at)+(own?now.time:0), total=sum(lines.length)
  function seek(t:number){
    let i=0
    while(i<lines.length-1 && t>=lengths[i]!){t-=lengths[i++]!}
    if(i===at && own && now.timed && now.state!=='ended')player.seek(t)
    else play(i,lines,t)
  }
  const matches=episodes.map((title,i)=>({title,i})).filter(({title,i})=>(title+' '+summaries[i]).toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="pod">
    <div className="podGrid">
      <section ref={panel} tabIndex={-1} data-started={!!lines.length} aria-label="Episode player" className="deck">
        <header key={index}>
          <div className="constellation" aria-hidden>
            {Array.from({length:10},(_,j)=><span key={j} style={{transform:'rotate('+j*36+'deg) translateX('+(j%2?68:58)+'px)'}}><Cover i={index+j}/></span>)}
            <Cover i={index}/>
          </div>
          <small>EPISODE {String(index+1).padStart(2,'0')} · {band}</small>
          <h2>{topic}</h2>
          <div>Priya &amp; Kabir · AI hosts</div>
        </header>
        <div className="transport">
          <button aria-label="Playback speed" onClick={()=>player.rate(now.rate >= 2 ? .75 : now.rate+.25)}>{now.rate}×</button>
          <button disabled={!index} aria-label="Previous episode" onClick={()=>choose(index-1)}>❮</button>
          <button disabled={!lines.length||loading} aria-label="Back 15 seconds" onClick={()=>seek(Math.max(0,elapsed-15))}>↶15</button>
          <button className="listen" disabled={loading} aria-label={playing?'Pause':'Play episode'} onClick={()=>void start()}>{playing?'Ⅱ':'▶'}</button>
          <button disabled={!lines.length||loading} aria-label="Forward 15 seconds" onClick={()=>seek(Math.min(total-1,elapsed+15))}>15↷</button>
          <button disabled={index===episodes.length-1} aria-label="Next episode" onClick={()=>choose(index+1)}>❯</button>
        </div>
        {lines===firstHello && <small>Built-in conversation · Hindi to English</small>}
        {loading && <div className="ember" role="status">{busy?'Writing your episode':'Preparing audio'}</div>}
        {(error||own&&now.error)?<p role="alert">{error||now.error}</p>:null}
        {!lines.length?<p>{summaries[index]} Press play to generate the conversation and transcript.</p>:<>
          <div className="timeline">{clock(elapsed)}<input aria-label="Episode position (estimated)" type="range" max={total} step=".1" disabled={loading} value={elapsed} onChange={e=>seek(+e.target.value)}/>≈{clock(total)}</div>
          <small>{own?now.note:''} · Turn {at+1} of {lines.length}</small>
          <nav>{['Summary','Transcript','Chapters'].map(v=><button key={v} aria-pressed={view===v} onClick={()=>show(v)}>{v}</button>)}</nav>
          {view==='Summary'?<p>{summaries[index]}</p>:view==='Chapters'?<div className="script">{lines.map((line,i)=>i%4===0?<button key={i} onClick={()=>play(i)}><small>PART {1+i/4} · ≈{clock(sum(i))}</small>{line.split(/[.!?。？！]/)[0]?.slice(0,100)}</button>:null)}</div>:
          <div ref={list} className="script">{lines.map((line,i)=><button key={i} aria-current={at===i} onClick={()=>play(i)}><small>{i%2?'Kabir':'Priya'} · ≈{clock(sum(i))}</small><span dir="auto">{line}</span></button>)}</div>}
        </>}
      </section>
      <section className="catalog">
        <small>{LANGUAGES[home as Lang]} → {LANGUAGES[app.lang]}</small>
        <h2>Episode library</h2>
        <input type="search" aria-label="Search episodes" placeholder={'Search '+episodes.length+' episodes'} value={query} onChange={e=>search(e.target.value)}/>
        <div className="records">
          {!matches.length && <p>No episodes match your search.</p>}
          {matches.map(({title,i})=><button key={title} aria-pressed={index===i} onClick={()=>choose(i)}>
            <Cover i={i}/><span><b>{title}</b><small>{summaries[i]}</small></span>
            {index===i && playing?<span className="bars" aria-label="Playing"><i/><i/><i/></span>:<small>≈7m</small>}
          </button>)}
        </div>
      </section>
    </div>
  </div>
}
