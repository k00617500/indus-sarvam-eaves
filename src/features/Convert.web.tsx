import { View } from 'react-native'
import { Drop } from './Drop'
import { Camera, liveCamera } from './Camera'
import { useEffect, useRef, useState } from 'react'
import { DocumentPreview,mainLanguage,translatePages } from './DocumentPreview.web'
import type { Region } from '../platform/documents.web'
import { LANGUAGES } from '../core/places'
import { Button, Card, Columns, Field, Note, Row, T, Tabs } from '../design/ui'
import { convert } from '../providers/sarvam'
import { useApp } from '../state'
import { output, parsePages } from '../platform/documents.web'

// Store exports in memory only. Nothing is uploaded or persisted by the history list.
let recentFiles:{name:string;blob:Blob;at:number}[]=[]
function extensionIcon(ext:string){
  return ext==='pdf'?'file-text':ext==='png'?'image':ext==='jpg'?'camera':ext==='html'||ext==='json'?'code':ext==='zip'?'archive':'file'
}
const picker={fontFamily:'Urbanist_500Medium',width:'100%',fontSize:16,color:'white',background:'#303136',padding:14,borderRadius:14,border:'1px solid #58585f'}
const modes = ['Parse', 'Extract', 'Split', 'Classify', 'Translate'] as const
const formats = ['pdf', 'png', 'jpg', 'html', 'docx']
export function Convert() {
  const [recent,remember]=useState(recentFiles)
  const { lang } = useApp()
  const [file, choose] = useState<File>()
  const [mode, setMode] = useState<typeof modes[number]>('Parse')
  const [fields, setFields] = useState(''), [target, setTarget] = useState<string>(lang)
  const [result, show] = useState(''), [status, tell] = useState(''), [error, warn] = useState('')
  const [filename, rename] = useState('eaves.pdf')
  const input = useRef<HTMLInputElement>(null), camera = useRef<HTMLInputElement>(null)
  const active = useRef<AbortController | null>(null), cached = useRef<string[]>([])
  useEffect(() => () => active.current?.abort(), [])
  const busy = !!status, split = mode === 'Split', structured = mode === 'Extract' || mode === 'Classify'
  const [source,detect]=useState('')
  const layout=useRef<Region[][]>([]), translated=useRef<Region[][]>([])
  const clear = () => { show(''); warn('') }
  const [tools, expand] = useState(false)

  const [live,openCamera]=useState(false)
  const select = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if(f)void accept(f)
  }
  async function accept(f:File){
    if (active.current) return
    openCamera(false)
    clear(); choose(undefined); cached.current = []
    if (!f.size || f.size > 25 * 1024 * 1024) return warn('Choose a non-empty file up to 25 MB.')
    if (!/\.(docx|html?|jpe?g|png|pdf)$/i.test(f.name)) return warn('Use a PDF, PNG, JPG, HTML or DOCX file.')
    const job = new AbortController()
    active.current = job; tell('Preparing file…')
    try {
      layout.current=[]
      translated.current=[]
      detect('')
      const pages=await parsePages(f,job.signal,tell,layout.current)
      job.signal.throwIfAborted()
      if(!layout.current.length)layout.current=pages.map(page=>page.split('\n').map(text=>({text})))
      cached.current=pages
      tell('Detecting language…')
      const code=await mainLanguage(pages)
      job.signal.throwIfAborted()
      detect(code)
      setTarget(code===lang?(lang==='en'?'hi-IN':'en'):lang)
      choose(f); rename(f.name.replace(/\.[^.]+$/, '') + '-eaves.pdf')
      setMode('Parse'); expand(false); setFields('')
    } catch(e) { if (!job.signal.aborted) warn(e instanceof Error?e.message:'Could not open the file.') }
    finally { active.current=null; tell('') }
  }
  async function run(download = false) {
    if (!file || active.current) return
    const job = new AbortController(), signal = job.signal
    active.current = job; warn(''); tell(download ? 'Preparing file…' : 'Reading…')
    try {
      if (download) {
        const ext = filename.split('.').pop()?.toLowerCase()
        if (!split && (!ext || !filename.includes('.') || ![...formats,...(structured && result ? ['json'] : [])].includes(ext))) throw Error('Choose a supported extension.')
        let content = result
        if (!content && ['html','docx'].includes(ext!)) {
          const pages = cached.current.length ? cached.current : await parsePages(file, signal, tell)
          signal.throwIfAborted(); cached.current = pages; content = pages.join('\n\n')
          if (!content.trim()) throw Error('No text found. Try a clearer scan.')
        }
        const same=file.name.toLowerCase().endsWith('.'+ext)
        const b = !result && same ? file : await output(file, ext!, content, split ? JSON.parse(result).starts : undefined,mode==='Translate'&&result?translated.current:undefined)
        signal.throwIfAborted()
        const a = document.createElement('a')
        a.href = URL.createObjectURL(b); a.download = b.type === 'application/zip' ? filename.replace(/\.[^.]+$/, '') + '.zip' : filename
        let bytes=0
        recentFiles=[{name:a.download,blob:b,at:Date.now()},...recentFiles].slice(0,6).filter(item=>(bytes+=item.blob.size)<=64000000)
        remember(recentFiles)
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        return
      }
      show('')
      if (structured && !fields.split(',').some(v => v.trim())) throw Error('Enter the names separated by commas.')
      if (split && !/\.pdf$/i.test(file.name)) throw Error('Choose a multi-page PDF to split.')
      const pages = cached.current.length ? cached.current : await parsePages(file, signal, tell)
      signal.throwIfAborted()
      const text = pages.join('\n\n')
      if (!text.trim()) throw Error('No text was found. Try a clearer scan.')
      cached.current = pages
      tell('Processing…')
      let answer = text
      if (mode === 'Translate') {
        if(!source || source===target)throw Error('Choose two different languages.')
        let kept=0
        translated.current=await translatePages(layout.current,source,target,signal,tell,n=>{kept+=n})
        if(kept)warn(kept===1?'One line could not be translated safely and stays as it was.':kept+' lines could not be translated safely and stay as they were.')
        answer=translated.current.map(page=>page.map(r=>r.translated).join('\n')).join('\n\n')
      } else if (mode !== 'Parse') {
        const input = split ? pages.map((v,i) => '[Page '+(i+1)+']\n'+v.slice(0,Math.floor(55000/pages.length))).join('\n') : text
        if (input.length > 60000) throw Error('This document has too much text. Split it into smaller PDFs first.')
        answer = (await convert({ mode, input, to: structured ? fields : '' }, signal)).text
      }
      signal.throwIfAborted()
      show(answer)
      rename(filename.replace(/\.[^.]+$/, structured ? '.json' : '.pdf'))
    } catch(e) { if (!signal.aborted) warn(e instanceof Error ? e.message : 'Could not process this document.') }
    finally { active.current = null; tell('') }
  }
  return <>
    {busy ? <Card>
      <div className="ember" role="status">{status}</div>
      <progress aria-label={status} style={{width:'100%',accentColor:'#dfff50'}} max={100} value={undefined} />
      <Button label="Cancel" onPress={()=>active.current?.abort()} />
    </Card> : !file ? <Card>
      {live ? <Camera onShot={({uri})=>{
        const bytes=Uint8Array.from(atob(uri.split(',')[1]!), c=>c.charCodeAt(0))
        void accept(new File([bytes],'scan.jpg',{type:'image/jpeg'}))
      }} onChoose={()=>input.current?.click()} onClose={()=>openCamera(false)} /> : <>
      <Drop label="Upload document" detail="PDF, PNG, JPG, HTML or DOCX · 25 MB maximum" pick={()=>input.current?.click()} file={accept} warn={warn} />
      <T center kind="small">One file at a time. Scans and PDF pages use online text recognition.</T>
      <Button label="Scan document" icon="camera" onPress={()=>liveCamera?openCamera(true):camera.current?.click()} />
      </>}
      <input hidden ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,.docx,.html,.htm" onChange={select} />
      <input hidden ref={camera} type="file" capture="environment" accept="image/jpeg,image/png" onChange={select} />


    </Card> : <>
      <Columns side={<>
      <Card>
        <T kind="heading">Document language</T>
        <select aria-label="Document language" value={source} onChange={e=>{clear();detect(e.target.value)}} style={picker}>
          <option value="">Choose the main language</option>
          {Object.entries(LANGUAGES).map(([code,name])=><option key={code} value={code}>{name}</option>)}
        </select>
        <T>Translate the whole document?</T>
        <Row><Button label="Keep original" selected={mode!=='Translate'&&!result} onPress={()=>{clear();setMode('Parse');expand(false);rename(filename.replace(/\.json$/,'.pdf'))}} />
          <Button label="Translate" icon="globe" selected={mode==='Translate'} onPress={()=>{clear();setMode('Translate');expand(false);rename(filename.replace(/\.json$/,'.pdf'))}} /></Row>
        {mode==='Translate' && <>
          <select aria-label="Translate into" style={picker} value={target} onChange={e=>{clear();setTarget(e.target.value)}}>
            {Object.entries(LANGUAGES).map(([code,name])=><option disabled={source===code} key={code} value={code}>{name}</option>)}
          </select>
          <Button label="Translate all pages" disabled={!source||target===source} kind="primary" onPress={()=>void run()} />
          <T kind="small">Only the main language is translated. Check spacing in the saved copy.</T>
        </>}
      </Card>
      {mode==='Translate' && !!result && !tools && <Card><T kind="heading">Translation</T><pre style={{fontFamily:'Urbanist_500Medium',color:'inherit',whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:280,overflow:'auto'}}>{result}</pre></Card>}
      {(!split || result) && <Card>
        <T kind="heading">Save as</T>
        {!split && <>
          <Field label="File extension" value={filename} onChangeText={rename} />
          <Row>{[...formats,...(structured && result ? ['json'] : [])].map(ext=><Button key={ext} icon={extensionIcon(ext)} label={'.'+ext} selected={filename.endsWith('.'+ext)} onPress={()=>rename((filename.replace(/\.[^.]+$/,'')||'eaves')+'.'+ext)} />)}</Row>
        </>}
        <Button label={split?'Download PDFs as ZIP':'Download'} icon="download" kind="primary" onPress={()=>void run(true)} />
      </Card>}
      <Row>
      <Button label="Document tools" icon="file-text" selected={tools} onPress={()=>{expand(!tools);clear();setMode('Parse');rename(filename.replace(/\.json$/,'.pdf'))}} /></Row>
      {tools && <Card>
        <Tabs label="Document tools" options={modes.map((v,i)=>[v,v,(['file-text','list','scissors','tag','globe'] as const)[i]] as const)} value={mode} onChange={m => {
      if (!busy) { clear(); setMode(m); setFields(''); rename(filename.replace(/\.[^.]+$/, '.pdf')) }
    }} />

      <T kind="heading">{mode}</T>
      <T>{({ Parse:'Read text and tables in page order.', Extract:'Name the fields you want in the JSON result.', Split:'Separate a combined PDF into individual documents.', Classify:'Choose which category fits this document.', Translate:'Choose the target language above.' })[mode]}</T>

        {structured && <Field editable={!busy} label={mode==='Extract'?'Fields':'Categories'} placeholder={mode==='Extract'?'Invoice number, total':'Invoice, receipt, letter'} maxLength={300} value={fields} onChangeText={v=>{clear();setFields(v)}} />}

        {mode!=='Translate' && <Button label={mode} kind="primary" onPress={()=>void run()} />}
        {!!result && <pre style={{fontFamily:'Urbanist_500Medium',color:'inherit',whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:320,overflow:'auto'}}>{result}</pre>}
      </Card>}
      </>}>
        <Card>
          <DocumentPreview file={file} pages={cached.current} />
          <Button label="Choose another file" icon="upload" onPress={()=>{clear();choose(undefined);setMode('Parse');cached.current=[];layout.current=[];translated.current=[]}} />
        </Card>
      </Columns>
    </>}
    <Note bad text={error} />
    {!busy && <Card>
      <Row style={{justifyContent:'space-between'}}><T kind="heading">Recent conversions</T>
        {!!recent.length && <Button label="Clear list" kind="plain" icon="trash-2" onPress={()=>{recentFiles=[];remember([])}}/>}
      </Row>
      <T kind="small">{recent.length?'Download a copy again. This list clears when you reload.':'Your last six downloads appear here during this session.'}</T>
      {recent.map((item,i)=><Row key={item.at+'-'+i}>
        <View style={{flex:1,minWidth:100}}><T lines={1}>{item.name}</T><T kind="small">{new Date(item.at).toLocaleTimeString()} · {Math.ceil(item.blob.size/1024)} KB</T></View>
        <Button label="Save again" icon={extensionIcon(item.name.split('.').pop()||'')} onPress={()=>{
          const a=document.createElement('a')
          a.href=URL.createObjectURL(item.blob);a.download=item.name;a.click()
          setTimeout(()=>URL.revokeObjectURL(a.href),30000)
        }}/>
      </Row>)}
    </Card>}
  </>
}
