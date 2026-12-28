import { useState } from 'react'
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
    {photo ? <svg className="capture-art" aria-hidden viewBox="0 0 120 100">
      {label==='Scan a photo' ? <>
        <rect x="34" y="12" width="52" height="76" rx="5" fill="none" stroke="currentColor" strokeWidth="4"/>
        <path d="M45 30H75M45 42H75M45 54H70M45 66H74M26 4H15V20M94 4H105V20M26 96H15V80M94 96H105V80" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4"/>
      </> : <>
        <path d="M13 34Q13 26 21 26H36L43 16H77L84 26H99Q107 26 107 34V78Q107 86 99 86H21Q13 86 13 78Z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/>
        <circle cx="60" cy="55" r="20" fill="none" stroke="currentColor" strokeWidth="4"/>
      </>}
    </svg> : <span className="folder" aria-hidden><i/><i/><i/></span>}
    <strong>{label}</strong>
    <span>{reading?'Opening…':over?'Release to open':'Drop one file or click to select'}</span>
    {!compact&&<small>{detail??'PNG, JPG or WebP · 15 MB maximum'}</small>}
  </button>
}
