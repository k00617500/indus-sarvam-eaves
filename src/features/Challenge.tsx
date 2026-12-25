import { useState } from 'react'
import { PACKS,PHRASES } from '../content/phrases'
import type { Lang } from '../core/places'
import { Button, Card, Row, T } from '../design/ui'

/** A post fixes the round, so everyone who opens it gets the same five prompts. */
export function Challenge({id,lang,busy,publish}:{id:string;lang:Lang;busy:boolean;publish:(score:number)=>Promise<boolean>}){
  const [index,step]=useState(-1)
  const [score,setScore]=useState(0)
  const [sent,shared]=useState(false)
  const pack=PACKS[lang]
  if(!pack || lang==='en')return <T>That phrase pack is unavailable.</T>
  const list=PHRASES.filter(p=>pack[p.id])
  if(list.length<5)return null
  const seed=Array.from(id).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0)
  const offset=(seed+index)%list.length
  const prompt=list[offset]!
  if(index<0)return <Button icon="play" label="Play challenge" onPress={()=>step(0)}/>
  const correct=(seed>>>(index*3))%3
  return <Card tone="blue">
    {index<5 ? <>
      <T kind="label">Phrase {index+1} of 5 · {score} correct</T>
      <T kind="script">{pack[prompt.id]!.native}</T>
      {[0,1,2].map(i=>{
        const option=list[(offset+(i-correct+3)%3)%list.length]!
        return <Button key={option.id} label={option.en} onPress={()=>{if(option.id===prompt.id)setScore(score+1);step(index+1)}}/>
      })}
    </> : <>
      <T kind="heading">You got {score} of 5</T>
      <T kind="small">Scores are self-reported. Share yours as a public reply or keep it private.</T>
      <Row><Button label={sent?'Shared':'Share score publicly'} disabled={busy||sent} onPress={()=>void publish(score).then(shared)}/>
      <Button label="Play again" onPress={()=>{setScore(0);step(0);shared(false)}}/></Row>
    </>}
  </Card>
}
