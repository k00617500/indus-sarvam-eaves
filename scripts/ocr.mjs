// Copies the on-device text reader into public/ocr so the site serves it itself.
import { copyFileSync, mkdirSync, statSync } from 'node:fs'

const LANGS = { 'hi-IN': 'hin', 'ta-IN': 'tam', 'bn-IN': 'ben', 'te-IN': 'tel', 'mr-IN': 'mar', 'kn-IN': 'kan', 'gu-IN': 'guj', 'ml-IN': 'mal', 'pa-IN': 'pan', 'od-IN': 'ori' }
mkdirSync('public/ocr/core', { recursive: true })
mkdirSync('public/ocr/lang', { recursive: true })
copyFileSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js')
for (const v of ['', '-simd', '-relaxedsimd'])
  copyFileSync(`node_modules/tesseract.js-core/tesseract-core${v}-lstm.wasm.js`, `public/ocr/core/tesseract-core${v}-lstm.wasm.js`)
for (const code of ['eng', ...Object.values(LANGS)])
  copyFileSync(`node_modules/@tesseract.js-data/${code}/4.0.0_best_int/${code}.traineddata.gz`, `public/ocr/lang/${code}.traineddata.gz`)
export const packs = Object.fromEntries(Object.entries(LANGS).map(([lang, file]) =>
  [lang, { file, mb: Math.max(1, Math.round(statSync(`public/ocr/lang/${file}.traineddata.gz`).size / 1e6)) }]))
