import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate'
import type * as PDF from 'pdfjs-dist'
import { convert } from '../providers/sarvam'

const xml = (v: string) => v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
const blob = (bytes: Uint8Array, type: string) => new Blob([Uint8Array.from(bytes)], { type })
const image = (c: HTMLCanvasElement, type: string) => new Promise<Blob>((ok, fail) => c.toBlob(b => b ? ok(b) : fail(Error('Could not render page.')), type, .93))
function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w)); canvas.height = Math.max(1, Math.round(h))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'; ctx.fillRect(0,0,w,h)
  return ctx
}
export async function* render(file: File) {
  if (/\.pdf$/i.test(file.name)) {
    const win = window as Window & { eavesPDF?: typeof PDF }
    if (!win.eavesPDF) await new Promise<void>((ok, fail) => {
      const tag = document.createElement('script')
      tag.type = 'module'; tag.src = (process.env.EXPO_BASE_URL || '') + '/pdf/start.js'
      tag.onload = () => ok(); tag.onerror = () => fail(Error('Could not load PDF reader.'))
      document.head.appendChild(tag)
    })
    const task = win.eavesPDF!.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false })
    try {
      const pdf = await task.promise
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i), size = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: 2100 / Math.max(size.width, size.height) })
        const ctx = sheet(viewport.width, viewport.height)
        await page.render({ canvas: ctx.canvas, viewport }).promise
        yield ctx.canvas
        page.cleanup()
      }
    } finally { await task.destroy() }
  } else {
    const src = await createImageBitmap(file)
    const scale = Math.min(1, 2400 / Math.max(src.width,src.height))
    const ctx = sheet(src.width * scale, src.height * scale)
    ctx.drawImage(src, 0, 0, ctx.canvas.width, ctx.canvas.height)
    src.close()
    yield ctx.canvas
  }
}
/** Word cuts one sentence into many runs, so text is read, translated and put back by paragraph. Reading and saving use the same order. */
function paragraphs(doc: Document) {
  const found = new Map<Element, { nodes: Element[]; text: string }>()
  for (const node of Array.from(doc.getElementsByTagNameNS('*', '*'))) {
    if (!['t', 'tab', 'br'].includes(node.localName) || node.parentElement?.localName !== 'r') continue
    let p: Element | null = node.parentElement
    while (p && p.localName !== 'p') p = p.parentElement
    if (!p) continue
    const line = found.get(p) ?? { nodes: [], text: '' }
    if (node.localName === 't') line.nodes.push(node)
    line.text += node.localName === 't' ? (node.textContent ?? '').replace(/\s/g, ' ') : ' '
    found.set(p, line)
  }
  return [...found.values()].filter(line => line.nodes.length && line.text.trim())
}
export async function readText(file: File) {
  if (/\.docx$/i.test(file.name)) {
    const name = 'word/document.xml'
    const bytes = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: f => f.name === name && f.originalSize < 32000000 })[name]
    if (!bytes) throw Error('Cannot read this DOCX.')
    const doc = new DOMParser().parseFromString(strFromU8(bytes), 'application/xml')
    return paragraphs(doc).map(p => p.text).join('\n')
  }
  if (/\.html?$/i.test(file.name)) {
    const template = document.createElement('template')
    template.innerHTML = (await file.text()).replace(/<\/t[dh]\s*>\s*(?=<t[dh]\b)/gi,' | ').replace(/<\/?(?:br|p|tr|div|li|h[1-6])\b[^<>]*>/gi,'\n')
    template.content.querySelectorAll('script,style,iframe,object').forEach(x => x.remove())
    return (template.content.textContent ?? '').split('\n').map(line => line.trimEnd()).join('\n').replace(/\n{3,}/g,'\n\n').trim()
  }
  return null
}

export async function parsePages(file: File, signal: AbortSignal, progress: (v: string) => void, layout: Region[][] = []) {
  const text = await readText(file)
  if (text !== null) return [text]
  const pages: string[] = []
  const batch:string[]=[]
  async function flush(){
    const results=await Promise.all(batch.splice(0).map(input=>convert({mode:'Parse',input},signal)))
    for(const response of results){
      pages.push(response.text)
      layout.push(response.blocks?.length ? response.blocks : [{text:response.text}])
    }
  }
  for await (const canvas of render(file)) {
    signal.throwIfAborted()
    progress('Reading page ' + (pages.length + batch.length + 1) + '…')
    let input = ''
    for (const quality of [.9,.76,.58,.4,.25]) {
      input = canvas.toDataURL('image/jpeg',quality)
      if (input.length < 1890000) break
    }
    if (input.length >= 1890000) throw Error('This page is too dense. Try a smaller scan.')
    canvas.width = 0
    batch.push(input)
    if(batch.length===2) await flush()
  }
  if(batch.length) await flush()
  return pages
}

function* typeset(text: string) {
  let ctx = sheet(1240,1754), y = 96
  for (const paragraph of text.split('\n')) {
    let line = ''
    ctx.font = '26px sans-serif'
    for (const char of [...paragraph, '\n']) {
      if (char !== '\n' && ctx.measureText(line + char).width < 1090) { line += char; continue }
      if (y > 1680) {
        yield ctx.canvas
        ctx = sheet(1240,1754); y = 96; ctx.font = '26px sans-serif'
      }
      ctx.fillStyle = '#151518'; ctx.fillText(line,70,y); y += 40
      line = char === '\n' ? '' : char
    }
  }
  yield ctx.canvas
}
function docx(text: string) {
  const ns = 'http://schemas.openxmlformats.org/'
  const data = zipSync({
    '[Content_Types].xml': strToU8('<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': strToU8('<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml': strToU8('<w:document xmlns:w="'+ns+'wordprocessingml/2006/main"><w:body>'+text.split('\n').map(s=>'<w:p><w:r><w:t xml:space="preserve">'+xml(s)+'</w:t></w:r></w:p>').join('')+'</w:body></w:document>')
  })
  return blob(data,'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
}
export async function output(file: File, ext: string, result: string, starts?: number[], layout?:Region[][]) {
  if(ext==='docx' && layout && /\.docx$/i.test(file.name)){
    let total=0
    const data=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{
      total+=f.originalSize
      if(total>80000000)throw Error('This document expands beyond 80 MB.')
      return true
    }})
    const name='word/document.xml'
    const doc=new DOMParser().parseFromString(strFromU8(data[name]!), 'application/xml')
    paragraphs(doc).forEach(({nodes,text},i)=>{
      const said=layout?.[0]?.[i]?.translated
      if(!said || said===text)return
      nodes.forEach((node,n)=>{node.textContent=n?'':said})
    })
    data[name]=strToU8(new XMLSerializer().serializeToString(doc))
    return blob(zipSync(data),'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
  }
  if(/\.(docx|html?)$/i.test(file.name))layout=undefined
  const win = window as Window & { PDFLib?: typeof import('pdf-lib') }
  if (!win.PDFLib && (starts || ext === 'pdf')) await new Promise<void>((ok, fail) => {
    const tag = document.createElement('script')
    tag.src = (process.env.EXPO_BASE_URL || '') + '/pdf/write.js'
    tag.onload = () => ok(); tag.onerror = () => fail(Error('Could not load PDF writer.'))
    document.head.appendChild(tag)
  })
  const zip: Record<string, Uint8Array> = {}
  if (starts) {
    const source = await win.PDFLib!.PDFDocument.load(await file.arrayBuffer())
    const indices = source.getPageIndices()
    if (starts[0] !== 1 || !starts.every((v,i) => Number.isInteger(v) && v > (starts[i-1] ?? 0) && v <= indices.length)) throw Error('Invalid page groups. Please retry.')
    for (const [i,n] of starts.entries()) {
      const part = await win.PDFLib!.PDFDocument.create()
      const pages = await part.copyPages(source, indices.slice(n-1,(starts[i+1] ?? indices.length+1)-1))
      pages.forEach(p => part.addPage(p))
      zip['document-'+(i+1)+'.pdf'] = await part.save()
    }
  } else {
    const text = result || await readText(file)
    if (['html','docx','json'].includes(ext)) {
      if (!text) throw Error('Run Parse first to turn a scan into editable text.')
      if (ext === 'docx') return docx(text)
      if (ext === 'json') return new Blob([text], { type: 'application/json' })
      return new Blob(['<!doctype html><meta charset="utf-8"><title>Eaves</title><pre style="white-space:pre-wrap">'+xml(text)+'</pre>'], { type:'text/html' })
    }
    const pdf = ext === 'pdf' ? await win.PDFLib!.PDFDocument.create() : null
    let index=0
    for await (const c of text && !layout ? typeset(text) : render(file)) {
      if(layout)paint(c,layout[index++]!)
      const b = await image(c, ext === 'png' ? 'image/png' : 'image/jpeg')
      const bytes = new Uint8Array(await b.arrayBuffer())
      if (pdf) {
        const img = await pdf.embedJpg(bytes)
        const page = pdf.addPage([img.width / 2, img.height / 2])
        page.drawImage(img, { width: page.getWidth(), height: page.getHeight() })
      } else zip['page-'+(Object.keys(zip).length+1)+'.'+ext] = bytes
      c.width = 0
    }
    if (pdf) return blob(await pdf.save(),'application/pdf')
    if (Object.keys(zip).length === 1) return blob(Object.values(zip)[0]!, ext === 'png' ? 'image/png' : 'image/jpeg')
  }
  return blob(zipSync(zip, { level: 0 }), 'application/zip')
}

export type Region={text:string;box?:number[];translated?:string}
function paint(canvas:HTMLCanvasElement,regions:Region[]){
  const g=canvas.getContext('2d')!
  for(const r of regions){
    if(!r.translated||r.text===r.translated)continue
    if(!r.box||r.box.length!==4)throw Error('No layout for this page. Choose DOCX or HTML.')
    const [x,y,right,bottom]=r.box.map((n,i)=>Math.round(n*(i%2?canvas.height:canvas.width))) as [number,number,number,number]
    const w=right-x,h=bottom-y
    if(w<=0||h<=0)continue
    const [a,b,c]=g.getImageData(Math.max(0,x-2),Math.max(0,y),1,1).data
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
    g.fillStyle='rgb('+[a,b,c]+')';g.fillRect(x,y,w,h)
    g.fillStyle=a!+b!+c!>370?'#111':'white'
    let size=Math.min(72,h*.76), lines:string[]=[]
    for(;size>=4;size*=.9){
      g.font=size+'px sans-serif';lines=[]
      for(const p of r.translated.replace(/<[^>]+>/g,' ').split('\n')){
        let line=''
        for(const word of p.split(/\s+/)){
          if(line && g.measureText(line+' '+word).width>w){lines.push(line);line=''}
          line+= (line?' ':'')+word
        }
        lines.push(line)
      }
      if(lines.length*size*1.25<=h)break
    }
    lines.forEach((line,i)=>g.fillText(line,x,y+(i+.8)*h/lines.length,w))
    g.restore()
  }
}
