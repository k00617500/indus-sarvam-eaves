import { useRef,useState } from 'react'
import { Drop } from './Drop'
import { Camera, liveCamera } from './Camera'
import { Button } from '../design/ui'
import { parsePages } from '../platform/documents.web'
import { maxUpload } from '../core/reading'
import type { InputProps } from './ReadingInput'

export function ReadingInput({submit,warn}:InputProps){
  const input=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null)
  const [live,show]=useState(false)
  function accept(f:File){
    show(false)
    if(!f.size || f.size>maxUpload)return warn('Choose a nonempty file up to 25 MB.')
    if(!/\.(pdf|docx|html?|txt|jpe?g|png|webp)$/i.test(f.name))return warn('Choose a supported document or photo.')
    submit(f.name,async(signal,progress)=>/\.txt$/i.test(f.name)?[await f.text()]:parsePages(f,signal,progress))
  }
  function select(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0]
    e.target.value=''
    if(file)accept(file)
  }
  return <>
    {live?<Camera onShot={({uri})=>accept(new File([Uint8Array.from(atob(uri.split(',')[1]!),c=>c.charCodeAt(0))],'scan.jpg',{type:'image/jpeg'}))}
      onChoose={()=>input.current?.click()} onClose={()=>show(false)}/>:
      <><Drop label="Upload document" detail="PDF, DOCX, TXT, HTML, PNG, JPG, WebP · 25 MB" pick={()=>input.current?.click()} file={accept} warn={warn}/>
      <Button label="Scan document" icon="camera" onPress={()=>liveCamera?show(true):camera.current?.click()}/></>}
    <input hidden type="file" ref={input} accept=".pdf,.docx,.html,.htm,.txt,.jpg,.jpeg,.png,.webp" onChange={select}/>
    <input hidden type="file" ref={camera} accept="image/*" capture="environment" onChange={select}/>
  </>
}
