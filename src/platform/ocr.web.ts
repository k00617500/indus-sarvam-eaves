import { createWorker } from 'tesseract.js'
import data from '../content/ocrPacks.json'
import { joinRows, readingOrder, type Line } from '../core/ocrLines'

export interface Pack { id: string; label: string; code: string; /** The usual language, for words too short to tell. */ likely?: string; model?: string; tesseract?: string }
export const OCR_PACKS: Pack[] = data.packs
export const ocrSupported = true
const here = () => new URL(`${process.env.EXPO_BASE_URL ?? ''}/ocr`, location.origin).href
/** Below this the reader is guessing. */
const FLOOR = .6

async function open(uri: string) { const image = new Image(); image.src = uri; await image.decode(); return image }
/** Shrinks very large photos. Tesseract also reads better without colour. */
async function shrink(uri: string, grey: boolean) {
  const image = await open(uri), scale = Math.min(1, 1800 / Math.max(image.width, image.height)), canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale)
  const ctx = canvas.getContext('2d')!
  if (grey) ctx.filter = 'grayscale(1) contrast(1.15)'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** Downloads a model once, checks that it is the exact file we tested, and hands the reader a private address for it. */
async function model(name: string, onBytes: (n: number) => void, signal: AbortSignal) {
  const { size, sha256 } = data.models[name as keyof typeof data.models], url = `${here()}/paddle/${name}_onnx_infer.tar`
  const store = await caches.open('eaves-ocr-1').catch(() => null), kept = await store?.match(url)
  const r = kept ?? await fetch(url, { signal })
  if (!r.ok || !r.body) throw new Error('The reader’s files could not be downloaded. Check your connection and try again.')
  const parts: Uint8Array<ArrayBuffer>[] = []
  for (const stream = r.body.getReader(); ;) { const { done, value } = await stream.read(); if (done) break; parts.push(value); onBytes(value.length) }
  const file = new Blob(parts), sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('')
  if (file.size !== size || sum !== sha256) { await store?.delete(url); throw new Error('The reader’s files did not arrive in one piece. Try again.') }
  if (!kept) await store?.put(url, new Response(file)).catch(() => {})
  return URL.createObjectURL(file)
}

interface Reader { pack: string; ask: <R>(type: string, payload: object, give?: Transferable[]) => Promise<R>; close: () => void }
/** The last reader stays open, so a second photo takes about a second. */
let reader: Reader | undefined
async function paddle(pack: Pack, onProgress: (p: number) => void, signal: AbortSignal): Promise<Reader> {
  if (reader?.pack === pack.id) return reader
  reader?.close(); reader = undefined
  const names = ['PP-OCRv5_mobile_det', pack.model!] as const, all = names.reduce((s, n) => s + data.models[n as keyof typeof data.models].size, 0)
  let got = 0
  const [det, rec] = await Promise.all(names.map(n => model(n, b => onProgress(.8 * (got += b) / all), signal)))
  const base = here() + '/paddle/', worker = new Worker(base + 'worker.js', { type: 'module' })
  let next = 0
  const ask: Reader['ask'] = (type, payload, give = []) => new Promise((done, fail) => {
    const id = ++next, off = () => { worker.removeEventListener('message', hear); worker.removeEventListener('error', broke) }
    const hear = (e: MessageEvent) => { if (e.data?.requestId !== id) return; off(); if (e.data.status === 'success') done(e.data.payload); else fail(new Error('The reader stopped. Try a smaller photo.')) }
    const broke = () => { off(); fail(new Error('The reader could not start in this browser.')) }
    worker.addEventListener('message', hear); worker.addEventListener('error', broke)
    worker.postMessage({ kind: 'worker-transport-request', type, payload, requestId: id }, give)
  })
  const made: Reader = { pack: pack.id, ask, close: () => worker.terminate() }
  try {
    await ask('init', { options: {
      pipelineConfig: {
        pipelineName: 'OCR', raw: {}, warnings: [], unsupportedFeatures: [], pipelineBatchSize: 1, textDetectionBatchSize: 1, textRecognitionBatchSize: 6,
        modelSelection: { textDetectionModelName: names[0], textRecognitionModelName: names[1] }, assets: { det: { url: det }, rec: { url: rec } },
        runtimeDefaults: { text_det_limit_side_len: 64, text_det_limit_type: 'min', text_det_max_side_limit: 1800, text_det_thresh: .3, text_det_box_thresh: .6, text_det_unclip_ratio: 1.5, text_rec_score_thresh: 0 },
      },
      ortOptions: { backend: 'wasm', wasmPaths: { mjs: base + 'ort.js', wasm: base + 'ort.wasm' }, numThreads: 1, disableWasmProxy: true },
    } })
  } catch (e) { made.close(); throw e } finally { URL.revokeObjectURL(det!); URL.revokeObjectURL(rec!) }
  return reader = made
}

/** Reads the words on this device: PaddleOCR where it has a good model, Tesseract for the rest. The photo never leaves the browser. */
export async function readText(uri: string, pack: Pack, onProgress: (p: number) => void, signal: AbortSignal): Promise<Line[]> {
  if (!pack.model) return tesseract(uri, pack.tesseract!, onProgress, signal)
  const canvas = await shrink(uri, false), r = await paddle(pack, onProgress, signal)
  onProgress(.9)
  const imageBitmap = await createImageBitmap(canvas), { width: w, height: h } = canvas
  const [out] = await r.ask<{ items: { poly: [number, number][]; text: string; score: number }[] }[]>('predict', { sources: [{ kind: 'imageBitmap', imageBitmap }], params: {} }, [imageBitmap])
    .catch((e: unknown) => { r.close(); reader = undefined; throw e })
  const lines = out!.items.filter(i => i.score >= FLOOR && /[\p{L}\p{N}]/u.test(i.text)).map(i => {
    const xs = i.poly.map(p => p[0] / w), ys = i.poly.map(p => p[1] / h)
    return { text: readingOrder(i.text.trim()), confidence: i.score, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(v => Math.max(0, Math.min(1, v))) }
  })
  return joinRows(lines, w / h)
}

async function tesseract(uri: string, pack: string, onProgress: (p: number) => void, signal: AbortSignal): Promise<Line[]> {
  const base = here()
  const image = await shrink(uri, true)
  const worker = await createWorker(pack, 1, {
    workerPath: `${base}/worker.min.js`, corePath: `${base}/core`, langPath: `${base}/lang`, workerBlobURL: false,
    logger: m => { if (m.status === 'recognizing text') onProgress(m.progress) },
  })
  const stop = () => void worker.terminate()
  if (signal.aborted) { stop(); throw new Error('Canceled') }
  signal.addEventListener('abort', stop)
  try {
    const { data } = await worker.recognize(image, {}, { text: true, blocks: true })
    return (data.blocks ?? []).flatMap(b => b.paragraphs).map(p => ({ text: p.text.trim(), confidence: p.confidence / 100,
      box: [p.bbox.x0 / image.width, p.bbox.y0 / image.height, p.bbox.x1 / image.width, p.bbox.y1 / image.height] })).filter(p => /[\p{L}\p{N}]{2}/u.test(p.text) && p.confidence > .5)
  } finally {
    signal.removeEventListener('abort', stop)
    if (!signal.aborted) await worker.terminate()
  }
}
