import { createWorker } from 'tesseract.js'

export const ocrSupported = true
export const OCR_PACKS: Record<string, { file: string; mb: number }> = JSON.parse(process.env.EXPO_PUBLIC_OCR_PACKS ?? '{}')

/** Shrink very large photos and drop colour, which the reader finds easier. */
export async function readable(uri: string): Promise<string> {
  const image = new Image()
  image.src = uri
  await image.decode()
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height))
  const w = Math.round(image.width * scale), h = Math.round(image.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.filter = 'grayscale(1) contrast(1.15)'
  ctx.drawImage(image, 0, 0, w, h)
  return canvas.toDataURL('image/png')
}

/** Tesseract, served from this site: the photo never leaves the browser. */
export async function readText(uri: string, pack: string, onProgress: (p: number) => void, signal: AbortSignal): Promise<{ text: string; confidence: number; box: number[] }[]> {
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
    return (data.blocks ?? []).flatMap(b => b.paragraphs).map(p => ({ text: p.text.trim(), confidence: p.confidence / 100,
      box: [p.bbox.x0 / image.width, p.bbox.y0 / image.height, p.bbox.x1 / image.width, p.bbox.y1 / image.height] })).filter(p => /[\p{L}\p{N}]{2}/u.test(p.text) && p.confidence > .5)
  } finally {
    signal.removeEventListener('abort', stop)
    if (!signal.aborted) await worker.terminate()
  }
}
