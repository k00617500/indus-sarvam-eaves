import { useEffect, useRef } from 'react'
import { PHRASES } from '../content/phrases'
import { LANGUAGES } from '../core/places'
import { useReducedMotion } from '../motion/useReducedMotion'
import { isLand } from '../motion/landPixels'

const cols=42, rows=15
function Panel({mode,label}:{mode:number; label:string}) {
  const canvas=useRef<HTMLCanvasElement>(null), calm=useReducedMotion()
  const wave=useRef(-1), pointer=useRef([-100,-100])
  useEffect(()=>{
    const el=canvas.current!,ctx=el.getContext('2d')!
    const stencil=document.createElement('canvas')
    stencil.width=cols;stencil.height=rows
    const g=stencil.getContext('2d')!
    g.font='bold 18px monospace';g.textAlign='center';g.fillText(String(PHRASES.length),21,14)
    const pixels=g.getImageData(0,0,cols,rows).data
    let frame=0,last=-100,visible=true
    const render=(time:number)=>{
      if(!calm) frame=requestAnimationFrame(render)
      if(!visible || time-last<85)return
      last=time
      const t=calm?0:time/1200, scan=wave.current<0?-1:(time-wave.current)/22
      ctx.clearRect(0,0,672,420);ctx.font='21px monospace';ctx.textAlign='center'
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const u=(x-20.5)/12,v=(7-y)/7.3,z=Math.sqrt(1-u*u-v*v)
        let strength=0
        if(mode===0 && z>=0)strength=isLand(((Math.atan2(u,z)*57.3+t*10+550)%360)-180,Math.asin(v)*57.3) ? .94 : .2
        if(mode===1)strength=pixels[(y*cols+x)*4+3]!/255
        if(mode===2)strength=Math.max(0,1-Math.abs(v-Math.sin(x*.36+t)*Math.cos(x*.12)*.82)*2)
        if(!strength)continue
        const near=Math.hypot(x-pointer.current[0]!,1.6*(y-pointer.current[1]!))
        const hover=near<4 || scan>0 && Math.abs(scan-x)<3
        ctx.fillStyle=hover?'#80ED99':strength>.7?'#DFF5E9':'#38A3A5'
        ctx.globalAlpha=hover?1:.32+strength*.66
        ctx.fillText(hover?'@+*#'[(x+y+Math.floor(t*13))%4]!:'.:+=#'[Math.round(strength*4)]!,x*16+8,y*28+24)
      }
    }
    const watch=new IntersectionObserver(([entry])=>{visible=!!entry?.isIntersecting})
    watch.observe(el);render(0)
    return ()=>{cancelAnimationFrame(frame);watch.disconnect()}
  },[mode,calm])
  return <button type="button" aria-label={'Animate '+label} onClick={()=>{wave.current=performance.now()}}
    onPointerMove={e=>{const rect=e.currentTarget.getBoundingClientRect();pointer.current=[(e.clientX-rect.left)/rect.width*cols,(e.clientY-rect.top)/(rect.width*.625)*rows]}}
    onPointerLeave={()=>{pointer.current=[-100,-100]}}
    style={{minWidth:0,borderRadius:18,background:'#071317',border:'1px solid #203A40',padding:16,color:'#dff5e9',font:'18px Urbanist_500Medium, sans-serif',cursor:'pointer'}}>
    <canvas aria-hidden ref={canvas} width={672} height={420} style={{width:'100%',display:'block',marginBottom:12}} />{label}
  </button>
}
export function Signals(){
  return <section aria-label="Explore Eaves" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,260px),1fr))',gap:14}}>
    <Panel mode={0} label={Object.keys(LANGUAGES).length+' learning languages'} />
    <Panel mode={1} label="Phrases in each full pack" />
    <Panel mode={2} label="Listen to a conversation" />
  </section>
}
