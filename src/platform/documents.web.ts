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
async function* render(file: File) {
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
export async function readText(file: File) {
  if (/\.docx$/i.test(file.name)) {
    const name = 'word/document.xml'
    const bytes = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: f => f.name === name && f.originalSize < 32000000 })[name]
    if (!bytes) throw Error('Cannot read this DOCX.')
    const doc = new DOMParser().parseFromString(strFromU8(bytes), 'application/xml')
    return Array.from(doc.getElementsByTagNameNS('*','p'), p => p.textContent).join('\n')
  }
  if (/\.html?$/i.test(file.name)) {
    const template = document.createElement('template')
    template.innerHTML = (await file.text()).replace(/<\/?(?:br|p|tr|div|li|h[1-6])\b[^>]*>/gi,'\n')
    template.content.querySelectorAll('script,style,iframe,object').forEach(x => x.remove())
    return template.content.textContent?.trim() || ''
  }
  return null
}

export async function parsePages(file: File, signal: AbortSignal, progress: (v: string) => void) {
  const text = await readText(file)
  if (text !== null) return [text]
  const pages: string[] = []
  for await (const canvas of render(file)) {
    signal.throwIfAborted()
    progress('Reading page ' + (pages.length + 1) + '…')
    let input = ''
    for (const quality of [.9,.76,.58,.4,.25]) {
      input = canvas.toDataURL('image/jpeg',quality)
      if (input.length < 1890000) break
    }
    if (input.length >= 1890000) throw Error('This page is too dense. Try a smaller scan.')
    pages.push((await convert({ mode: 'Parse', input }, signal)).text)
    canvas.width = 0
  }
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
export async function output(file: File, ext: string, result: string, starts?: number[]) {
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
    for await (const c of text ? typeset(text) : render(file)) {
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
