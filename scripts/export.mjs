// Web export plus everything that makes it installable and offline.
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { packs } from './ocr.mjs'

// Expo reads .env too, so the security policy and the app agree on the service address.
try { process.loadEnvFile() } catch { /* no .env here */ }
const release = process.argv.includes('--cloudflare')
const output = release ? '.expo/cloudflare' : 'dist'
const base = release ? '' : process.env.EAVES_BASE || ''
rmSync(output, { recursive: true, force: true })
execSync('npx expo export -p web --max-workers 3 --output-dir ' + output, { stdio: 'inherit', env: { ...process.env, EAVES_BASE: base, EXPO_PUBLIC_LOCAL_GATEWAY:base==='/eaves' && process.env.EAVES_LOCAL_GATEWAY==='1'?'1':'0', EXPO_PUBLIC_OCR_PACKS: JSON.stringify(packs) } })

// The router's sample icons are never shown, so they are left out.
rmSync(join(output, 'assets/node_modules/expo-router'), { recursive: true, force: true })
rmSync(join(output, 'metadata.json'), { force: true })
// The street map engine is served as plain files, because its worker has to load from our own address. Named .js so every web server sends them as scripts.
mkdirSync(join(output, 'map'), { recursive: true })
for (const name of ['maplibre-gl', 'maplibre-gl-worker', 'maplibre-gl-shared'])
  writeFileSync(join(output, 'map', name + '.js'), readFileSync('node_modules/maplibre-gl/dist/' + name + '.mjs', 'utf8').replace(/(maplibre-gl(?:-worker|-shared)?)\.mjs/g, '$1.js').replace(/\n\/\/# sourceMappingURL=.*/, ''))
writeFileSync(join(output, 'map/maplibre-gl.css'), readFileSync('node_modules/maplibre-gl/dist/maplibre-gl.css', 'utf8'))
writeFileSync(join(output, 'map/start.js'), "import * as engine from './maplibre-gl.js'\nengine.setWorkerUrl(new URL('./maplibre-gl-worker.js', import.meta.url).href)\nglobalThis.eavesMap = engine\ndispatchEvent(new Event('eaves-map'))\n")
const walk = d => readdirSync(d).flatMap(n => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]))
let html = readFileSync(join(output, 'index.html'), 'utf8')
html = html.replace('</head>', `  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' data: ${base==='/eaves' && process.env.EAVES_LOCAL_GATEWAY==='1'?'http://127.0.0.1:48163':''} ${process.env.EXPO_PUBLIC_API_ORIGIN || 'https://eaves-main.vercel.app'} https://tiles.openfreemap.org https://nominatim.openstreetmap.org; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://tiles.openfreemap.org; media-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'">
  <meta name="referrer" content="no-referrer">
  <meta name="description" content="Hear it. Understand it. Speak it.">
  <link rel="manifest" href="${base}/manifest.webmanifest">
  <link rel="apple-touch-icon" href="${base}/apple-touch-icon.png">
  <script src="${base}/register.js" defer></script>
</head>`)
writeFileSync(join(output, 'index.html'), html)
writeFileSync(join(output, '404.html'), html) // GitHub Pages serves this for deep links
writeFileSync(join(output, 'register.js'), `if (window.self === window.top && 'serviceWorker' in navigator) navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/' }).then(reg => {
  if (!reg) return
  const offer = worker => {
    if (!worker || !navigator.serviceWorker.controller) return
    if (location.hostname === 'localhost') { worker.postMessage('update'); return }
    const b = document.createElement('button')
    b.textContent = 'A new version of eaves is ready. Tap to update.'
    b.style.cssText = 'position:fixed;left:16px;right:16px;bottom:80px;z-index:9;padding:14px;border:0;border-radius:24px;background:#121211;color:#F4F4F1;font:500 14px system-ui'
    b.onclick = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); worker.postMessage('update') }
    document.body.appendChild(b)
  }
  if (reg.waiting) offer(reg.waiting)
  reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', e => { if (e.target.state === 'installed') offer(e.target) }))
})\n`)
// The reader and its language files are large, so they are cached only once used.
const files = walk(output).map(f => relative(output, f).replaceAll('\\', '/'))
  .filter(f => !f.endsWith('.mp4') && !f.startsWith('ocr/') && !['sw.js', 'metadata.json'].includes(f))
const version = createHash('sha256').update(files.map(f => f + createHash('sha1').update(readFileSync(join(output, f))).digest('hex')).join()).digest('hex').slice(0, 10)
writeFileSync(join(output, 'sw.js'), `const CACHE = 'eaves-${version}', OCR = 'eaves-ocr-1', BASE = '${base}/'
const FILES = ${JSON.stringify([`${base}/`, ...files.map(f => `${base}/${f}`)])}
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('eaves-') && k !== CACHE && k !== OCR).map(k => caches.delete(k)))).then(() => self.clients.claim())))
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
