import { useEffect,useState } from 'react'
import { identify,sameCode } from '../core/identify'
import { LANGUAGES } from '../core/places'
import { convert, SarvamError } from '../providers/sarvam'
import { render,type Region } from '../platform/documents.web'
import { Row,Button,T } from '../design/ui'

export async function mainLanguage(pages:string[]){
  const votes=new Map<string,number>()
  for(const page of pages){
    for(const line of page.replace(/<[^>]+>/g,' ').split(/\n|(?<=[.!?।])\s+/)){
      const top=(await identify(line))[0]
      if(!top)continue
      const code=sameCode(top.code)
      if(Object.hasOwn(LANGUAGES,code))votes.set(code,(votes.get(code)||0)+(line.match(/\p{L}/gu)?.length||0))
    }
  }
  return [...votes].sort((a,b)=>b[1]-a[1])[0]?.[0]||''
}

export async function translatePages(layout:Region[][],from:string,to:string,signal:AbortSignal,tell:(v:string)=>void,left?:(lines:number)=>void){
  const translated=layout.map(page=>page.map(region=>({...region})))
  const pending:{pieces:string[];index:number}[]=[]
  const entries=translated.flat().map(region=>{
    const pieces=region.text.split(/(<[^>]+>|https?:\/\/\S+|\S+@\S+|\n+|\|)/g).flatMap(v=>v.length>3000?v.match(/[\s\S]{1,2500}/gu)||[]:[v])
    pieces.forEach((text,index)=>{
      if(/\p{L}/u.test(text)&&!/^<|https?:\/\/|@/.test(text))pending.push({pieces,index})
    })
    return {region,pieces}
  })
  async function translateBatch(batch:string[]):Promise<string[]> {
    signal.throwIfAborted()
    try {
      const response = await convert({mode:'Segments',input:JSON.stringify(batch),from,to},signal)
      const values:unknown = JSON.parse(response.text)
      if (!Array.isArray(values) || values.length !== batch.length || !values.every(v => typeof v === 'string' && v.trim())) {
        throw new SarvamError('The translation did not include every passage.', 502)
      }
      if (response.kept) left?.(response.kept)
      return values
    } catch (error) {
      if (signal.aborted || !(error instanceof SarvamError) || error.status !== 502 || batch.length < 2) throw error
      const middle = Math.ceil(batch.length / 2)
      const first = await translateBatch(batch.slice(0,middle))
      const second = await translateBatch(batch.slice(middle))
      return [...first,...second]
    }
  }
  for(let i=0;i<pending.length;){
    signal.throwIfAborted()
    tell('Translating · '+(i+1)+' / '+pending.length)
    const batch:string[]=[]
    while(i+batch.length<pending.length && batch.length<8){
      const p=pending[i+batch.length]!
      if(batch.length && JSON.stringify(batch).length+p.pieces[p.index]!.length>2400)break
      batch.push(p.pieces[p.index]!)
    }
    const values = await translateBatch(batch)
    values.forEach((v,j)=>{
      const item=pending[i+j]!
      const old=item.pieces[item.index]!
      item.pieces[item.index]=old.replace(/\S[\s\S]*\S|\S/,()=>v.trim())
    })
    i+=batch.length
  }
  for(const {region,pieces} of entries)region.translated=pieces.join('')
  return translated
}

export function DocumentPreview({file,pages}:{file:File;pages:string[]}){
  const [page,go]=useState(0),[url,set]=useState('')
  useEffect(()=>{
    if(/\.(html?|docx)$/i.test(file.name))return
    let gone=false
    void (async()=>{
      let i=0
      for await(const c of render(file)){
        if(gone)return
        if(page===i++){set(c.toDataURL('image/jpeg',.72));return}
      }
    })().catch(()=>set(''))
    return ()=>{gone=true}
  },[page,file])
  return <>
    <T kind="strong">{file.name}</T>
    {url?<img alt={'Page '+(page+1)} style={{objectFit:'contain',maxHeight:'45vh',width:'100%',background:'#101014',borderRadius:12}} src={url}/>:<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#fff',padding:18,borderRadius:12,maxHeight:'42vh',overflow:'auto',color:'#161618'}}>{pages[page]}</pre>}
    {pages.length>1 && <Row><Button label="Previous" disabled={!page} onPress={()=>{set('');go(page-1)}}/><T>{page+1} / {pages.length}</T><Button label="Next" disabled={page+1>=pages.length} onPress={()=>{set('');go(page+1)}}/></Row>}
  </>
}
