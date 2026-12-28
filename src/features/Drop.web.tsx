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
        <rect x="29" y="9" width="62" height="82" rx="9" fill="#e8f4ff"/>
        <path d="M41 25H65M41 36H79M41 47H79M41 58H71M41 69H77" stroke="#697b94" strokeLinecap="round" strokeWidth="4"/>
        <path d="M31 4H15V20M89 4H105V20M31 96H15V80M89 96H105V80" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="5"/>
        <path className="beam" d="M9 50H111" stroke="#25dcb9" strokeWidth="4" strokeLinecap="round"/>
      </> : <>
        <path fill="#dfeaf4" d="M6 36Q6 24 18 24H33L43 11H77L87 24H102Q114 24 114 36V78Q114 90 102 90H18Q6 90 6 78Z"/>
        <circle cx="60" cy="54" r="30" fill="#1f2846" stroke="#a1b2cb" strokeWidth="4"/>
        <circle cx="60" cy="54" r="19" fill="#314c83" stroke="#66efdc" strokeWidth="3"/>
        <circle cx="52" cy="46" r="6" fill="white"/><circle cx="100" cy="36" r="4" fill="#ee516c"/>
      </>}
    </svg> : <span className="folder" aria-hidden><i/><i/><i/></span>}
    <strong>{label}</strong>
    <span>{reading?'Opening…':over?'Release to open':'Drop one file or click to select'}</span>
    {!compact&&<small>{detail??'PNG, JPG or WebP · 15 MB maximum'}</small>}
  </button>
}
