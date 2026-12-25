// Web export plus everything that makes it installable and offline.
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { packs } from './ocr.mjs'

const base = process.env.EAVES_BASE || ''
rmSync('dist', { recursive: true, force: true })
execSync('npx expo export -p web --clear', { stdio: 'inherit', env: { ...process.env, EXPO_PUBLIC_OCR_PACKS: JSON.stringify(packs) } })

// The router's sample icons are never shown, so they are left out.
rmSync('dist/assets/node_modules/expo-router', { recursive: true, force: true })
rmSync('dist/metadata.json', { force: true })
const walk = d => readdirSync(d).flatMap(n => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]))
let html = readFileSync('dist/index.html', 'utf8')
html = html.replace('</head>', `  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' data: https://api.sarvam.ai; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'">
  <meta name="referrer" content="no-referrer">
  <meta name="description" content="Hear it. Understand it. Speak it.">
  <link rel="manifest" href="${base}/manifest.webmanifest">
  <link rel="apple-touch-icon" href="${base}/apple-touch-icon.png">
  <script src="${base}/register.js" defer></script>
</head>`)
writeFileSync('dist/index.html', html)
writeFileSync('dist/404.html', html) // GitHub Pages serves this for deep links
writeFileSync('dist/register.js', `if ('serviceWorker' in navigator) navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/' }).then(reg => {
  const offer = worker => {
    if (!navigator.serviceWorker.controller) return
    const busy = [...document.querySelectorAll('input,textarea')].some(f => f.value)
    if (location.hostname === 'localhost' && !busy) { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); return worker.postMessage('update') }
    const b = document.createElement('button')
    b.textContent = 'A new version of eaves is ready. Tap to update.'
    b.style.cssText = 'position:fixed;left:16px;right:16px;bottom:80px;z-index:9;padding:14px;border:0;border-radius:24px;background:#121211;color:#F4F4F1;font:500 14px system-ui'
    b.onclick = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); worker.postMessage('update') }
    document.body.appendChild(b)
  }
  if (reg.waiting) offer(reg.waiting)
  reg.addEventListener('updatefound', () => reg.installing.addEventListener('statechange', e => { if (e.target.state === 'installed') offer(e.target) }))
})\n`)
// The reader and its language files are large, so they are cached only once used.
const files = walk('dist').map(f => relative('dist', f).replaceAll('\\', '/'))
  .filter(f => !f.startsWith('ocr/') && !['sw.js', 'metadata.json'].includes(f))
const version = createHash('sha256').update(files.map(f => f + createHash('sha1').update(readFileSync(join('dist', f))).digest('hex')).join()).digest('hex').slice(0, 10)
writeFileSync('dist/sw.js', `const CACHE = 'eaves-${version}', OCR = 'eaves-ocr-1', BASE = '${base}/'
const FILES = ${JSON.stringify([`${base}/`, ...files.map(f => `${base}/${f}`)])}
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== OCR).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting() })
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(() => caches.match(BASE)))
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && url.pathname.startsWith(BASE + 'ocr/')) { const copy = res.clone(); caches.open(OCR).then(c => c.put(e.request, copy)) }
    return res
  })))
})
`)
console.log(`PWA ready: ${files.length} files cached, base "${base || '/'}"`)
