import { createWorker } from 'tesseract.js'

export const ocrSupported = true
export const OCR_PACKS: Record<string, { file: string; mb: number }> = JSON.parse(process.env.EXPO_PUBLIC_OCR_PACKS ?? '{}')

/** Turn a quarter at a time, shrink very large photos, and drop colour. */
export async function rotate(uri: string, turns: number): Promise<string> {
  const image = new Image()
  image.src = uri
  await image.decode()
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height))
  const w = Math.round(image.width * scale), h = Math.round(image.height * scale)
  const canvas = document.createElement('canvas')
  const side = turns % 2
  canvas.width = side ? h : w; canvas.height = side ? w : h
  const ctx = canvas.getContext('2d')!
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((turns % 4) * Math.PI / 2)
  ctx.filter = 'grayscale(1) contrast(1.15)'
  ctx.drawImage(image, -w / 2, -h / 2, w, h)
  return canvas.toDataURL('image/png')
}

/** Tesseract, served from this site: the photo never leaves the browser. */
export async function readText(uri: string, pack: string, onProgress: (p: number) => void, signal: AbortSignal) {
  const base = new URL(`${process.env.EXPO_BASE_URL ?? ''}/ocr`, location.origin).href
  const worker = await createWorker(pack, 1, {
    workerPath: `${base}/worker.min.js`, corePath: `${base}/core`, langPath: `${base}/lang`, workerBlobURL: false,
    logger: m => { if (m.status === 'recognizing text') onProgress(m.progress) },
  })
  const stop = () => void worker.terminate()
  if (signal.aborted) { stop(); throw new Error('Canceled') }
  signal.addEventListener('abort', stop)
  try {
    const { data } = await worker.recognize(uri, {}, {text:true,blocks:true})
    const image = new Image()
    image.src=uri
    await image.decode()
    const boxes = (data.blocks??[]).map(b=>b.bbox)
    const box = boxes.length ? [Math.min(...boxes.map(b=>b.x0))/image.width,Math.min(...boxes.map(b=>b.y0))/image.height,
      Math.max(...boxes.map(b=>b.x1))/image.width,Math.max(...boxes.map(b=>b.y1))/image.height] : undefined
    return { text: data.text.trim(), confidence: data.confidence / 100,box }
  } finally {
    signal.removeEventListener('abort', stop)
    if (!signal.aborted) await worker.terminate()
  }
}
