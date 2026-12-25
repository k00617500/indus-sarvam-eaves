// Copies the on-device text readers into public/ocr so the site serves them itself.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const { from, models, packs } = JSON.parse(readFileSync('src/content/ocrPacks.json', 'utf8'))
for (const d of ['core', 'lang', 'paddle']) mkdirSync('public/ocr/' + d, { recursive: true })
copyFileSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js')
for (const v of ['', '-simd', '-relaxedsimd'])
  copyFileSync(`node_modules/tesseract.js-core/tesseract-core${v}-lstm.wasm.js`, `public/ocr/core/tesseract-core${v}-lstm.wasm.js`)
for (const { tesseract: code } of packs)
  if (code) copyFileSync(`node_modules/@tesseract.js-data/${code}/4.0.0_best_int/${code}.traineddata.gz`, `public/ocr/lang/${code}.traineddata.gz`)

const kit = 'node_modules/@paddleocr/paddleocr-js/dist/assets/', ort = 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep'
copyFileSync(kit + readdirSync(kit).find(f => /^worker-entry.*\.js$/.test(f)), 'public/ocr/paddle/worker.js')
copyFileSync(ort + '.mjs', 'public/ocr/paddle/ort.js') // Named .js so every web server sends it as a script.
copyFileSync(ort + '.wasm', 'public/ocr/paddle/ort.wasm')

// Vercel passes model requests on to PaddleOCR's own server (vercel.json). A copy in a folder has no such rule, so it needs the files.
const same = (bytes, name) => createHash('sha256').update(bytes).digest('hex') === models[name].sha256
if (process.env.EAVES_BASE || process.argv.includes('--models')) for (const name of Object.keys(models)) {
  const file = `public/ocr/paddle/${name}_onnx_infer.tar`
  if (existsSync(file) && same(readFileSync(file), name)) continue
  try {
    const bytes = Buffer.from(await (await fetch(`${from}${name}_onnx_infer.tar`, { signal: AbortSignal.timeout(180_000) })).arrayBuffer())
    if (!same(bytes, name)) throw new Error('the file is not the one we tested')
    writeFileSync(file, bytes)
  } catch (e) { console.warn(`Offline reader: ${name} is missing (${e.message}). Run the build again to retry.`) }
}
