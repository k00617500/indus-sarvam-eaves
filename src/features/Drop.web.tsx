import { useState } from 'react'
import { CaptureArt } from './CaptureArt'
import type { DropProps } from './Drop'

export function Drop({label,pick,warn,file,photo,detail,compact,disabled}:DropProps){
  const [over,hover]=useState(false)
  const [reading,set]=useState(false)
  async function receive(files:FileList){
    hover(false)
    if(disabled||reading)return
    if(files.length!==1)return warn('Drop one file at a time.')
    const f=files[0]!
    if(file && f.size>25*1024*1024)return warn('Choose a file up to 25 MB.')
    if(file)return file(f)
    if(!/^image\/(png|jpeg|webp)$/.test(f.type)||!f.size||f.size>15000000)return warn('Choose a PNG, JPG or WebP photo up to 15 MB.')
    set(true)
    try{
      const img=new Image()
      img.src=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(String(reader.result))
        reader.onerror=reject
        reader.readAsDataURL(f)
      })
      await img.decode()
      warn('')
      photo?.({uri:img.src,width:img.naturalWidth,height:img.naturalHeight})
    }catch{warn('Could not read this photo.')}
    finally{set(false)}
  }
  return <button type="button" className="inbox" aria-label={label} data-small={compact} data-over={over} aria-disabled={disabled||reading}
    onDragOver={e=>{e.preventDefault();hover(true)}} onDragLeave={()=>hover(false)}
    onDrop={e=>{e.preventDefault();void receive(e.dataTransfer.files)}} onClick={()=>{if(!reading&&!disabled)pick()}}>
    {photo ? <span className="capture-art" aria-hidden><CaptureArt kind={label==='Scan a photo'?'scan':'camera'} size={compact?64:148}/></span> : <span className="folder" aria-hidden><i/><i/><i/></span>}
    <strong>{label}</strong>
    <span>{reading?'Opening…':over?'Release to open':'Drop one file or click to select'}</span>
    {!compact&&<small>{detail??'PNG, JPG or WebP · 15 MB maximum'}</small>}
  </button>
}
