import { useEffect, useRef, useState } from 'react'
import { INDIAN } from '../core/places'
import { Button, Card, Field, Note, Row, T, Tabs } from '../design/ui'
import { convert } from '../providers/sarvam'
import { useApp } from '../state'
import { SarvamBrand } from './BuiltWith'
import { output, parsePages } from '../platform/documents.web'

const modes = ['Parse', 'Extract', 'Split', 'Classify', 'Translate'] as const
const formats = ['pdf', 'png', 'jpg', 'html', 'docx']
export function Convert() {
  const { lang } = useApp()
  const [file, choose] = useState<File>()
  const [mode, setMode] = useState<typeof modes[number]>('Parse')
  const [fields, setFields] = useState(''), [target, setTarget] = useState<string>(Object.hasOwn(INDIAN, lang) ? lang : 'hi-IN')
  const [result, show] = useState(''), [status, tell] = useState(''), [error, warn] = useState('')
  const [filename, rename] = useState('eaves.pdf')
  const input = useRef<HTMLInputElement>(null), camera = useRef<HTMLInputElement>(null)
  const active = useRef<AbortController | null>(null), cached = useRef<string[]>([])
  useEffect(() => () => active.current?.abort(), [])
  const busy = !!status, split = mode === 'Split', structured = mode === 'Extract' || mode === 'Classify'
  const clear = () => { show(''); warn('') }
  const [tools, expand] = useState(false)
  const [percent, progress] = useState(0)
  const select = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    clear(); choose(undefined); cached.current = []
    if (!f.size || f.size > 25 * 1024 * 1024) return warn('Choose a non-empty file up to 25 MB.')
    if (!/\.(docx|html?|jpe?g|png|pdf)$/i.test(f.name)) return warn('Use a PDF, PNG, JPG, HTML or DOCX file.')
    const job = new AbortController()
    active.current = job; tell('Preparing file…'); progress(0)
    try {
      for (let offset=0; offset<f.size; offset+=524288) {
        await f.slice(offset,offset+524288).arrayBuffer()
        job.signal.throwIfAborted()
        progress(Math.min(100,Math.round(100*(offset+524288)/f.size)))
      }
      await new Promise(r=>setTimeout(r,300))
      job.signal.throwIfAborted()
      choose(f); rename(f.name.replace(/\.[^.]+$/, '') + '-eaves.pdf')
      setMode('Parse'); expand(false); setFields('')
    } catch { if (!job.signal.aborted) warn('Could not open the file.') }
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
        const b = await output(file, ext!, content, split ? JSON.parse(result).starts : undefined)
        signal.throwIfAborted()
        const a = document.createElement('a')
        a.href = URL.createObjectURL(b); a.download = b.type === 'application/zip' ? filename.replace(/\.[^.]+$/, '') + '.zip' : filename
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
        const parts: string[] = []
        for (const page of pages) {
          const chars = Array.from(page)
          for (let i=0; i<chars.length; i+=4200) {
            signal.throwIfAborted()
            parts.push((await convert({ mode, input: chars.slice(i,i+4200).join(''), to: target },signal)).text)
          }
        }
        answer = parts.join('\n')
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
      <T>{status}</T>
      <progress aria-label={status} style={{width:'100%',accentColor:'#dfff50'}} max={100} value={!file?percent:undefined} />
      <Button label="Cancel" onPress={()=>active.current?.abort()} />
    </Card> : !file ? <Card>
      <T kind="heading">Choose a file</T>
      <T kind="small">PDF, PNG, JPG, HTML or DOCX · 25 MB maximum</T>
      <input hidden ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,.docx,.html,.htm" onChange={select} />
      <input hidden ref={camera} type="file" capture="environment" accept="image/jpeg,image/png" onChange={select} />
      <Row>
        <Button label="Upload document" kind="primary" disabled={busy} icon="upload" onPress={()=>input.current?.click()} />
        {<Button label="Scan document" disabled={busy} icon="camera" onPress={()=>camera.current?.click()} />}
      </Row>

    </Card> : <>
      {(!split || result) && <Card>
        <T kind="heading">Save as</T>
        {!split && <>
          <Field label="File extension" value={filename} onChangeText={rename} />
          <Row>{[...formats,...(structured && result ? ['json'] : [])].map(ext=><Button key={ext} label={'.'+ext} selected={filename.endsWith('.'+ext)} onPress={()=>rename((filename.replace(/\.[^.]+$/,'')||'eaves')+'.'+ext)} />)}</Row>
        </>}
        <Button label={split?'Download PDFs as ZIP':'Download'} icon="download" kind="primary" onPress={()=>void run(true)} />
      </Card>}
      <Row><Button label="Choose another file" icon="upload" onPress={()=>{clear();choose(undefined);setMode('Parse');cached.current=[]}} />
      <Button label="Document tools" icon="file-text" selected={tools} onPress={()=>{expand(!tools);clear();setMode('Parse');rename(filename.replace(/\.json$/,'.pdf'))}} /></Row>
      {tools && <Card>
        <Tabs label="Document tools" options={modes.map((v,i)=>[v,v,(['file-text','list','scissors','tag','globe'] as const)[i]] as const)} value={mode} onChange={m => {
      if (!busy) { clear(); setMode(m); setFields(''); rename(filename.replace(/\.[^.]+$/, '.pdf')) }
    }} />

      <T kind="heading">{mode}</T>
      <T>{({ Parse:'Read text and tables in page order.', Extract:'Name the fields you want in the JSON result.', Split:'Separate a combined PDF into individual documents.', Classify:'Choose which category fits this document.', Translate:'Translate the text into an Indian language.' })[mode]}</T>

        {structured && <Field editable={!busy} label={mode==='Extract'?'Fields':'Categories'} placeholder={mode==='Extract'?'Invoice number, total':'Invoice, receipt, letter'} maxLength={300} value={fields} onChangeText={v=>{clear();setFields(v)}} />}
      {mode==='Translate' && <Row>{Object.entries({...INDIAN,'ur-IN':'Urdu'}).map(([code,name])=><Button key={code} label={name} disabled={busy} selected={code===target} onPress={()=>{clear();setTarget(code)}} />)}</Row>}

        <Button label={mode} kind="primary" onPress={()=>void run()} />
        {!!result && <pre style={{color:'white',whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:320,overflow:'auto'}}>{result}</pre>}
      </Card>}
    </>}
    <Note bad text={error} />
    <SarvamBrand />
  </>
}
