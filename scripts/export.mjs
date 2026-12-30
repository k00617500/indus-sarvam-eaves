// Web export plus everything that makes it installable and offline.
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import './ocr.mjs'

// Expo reads .env too, so the security policy and the app agree on the service address.
try { process.loadEnvFile() } catch { /* no .env here */ }
const release = process.argv.includes('--cloudflare')
const output = release ? '.expo/cloudflare' : process.env.EAVES_OUT === '.expo/local-check' ? '.expo/local-check' : 'dist'
const base = release ? '' : process.env.EAVES_BASE || ''
rmSync(output, { recursive: true, force: true })
execSync('npx expo export -p web --max-workers 3 --output-dir ' + output, { stdio: 'inherit', env: { ...process.env, EAVES_BASE: base, EXPO_PUBLIC_LOCAL_GATEWAY:base==='/eaves' && process.env.EAVES_LOCAL_GATEWAY==='1'?'1':'0' } })

// Keep flags local so choosing a language never contacts an image service.
const flags = Object.values(JSON.parse(readFileSync('src/core/regions.json','utf8')))
mkdirSync(join(output,'flags'),{recursive:true})
for(const code of new Set([...flags,'gb','au','nz','ie','ve']))copyFileSync('node_modules/flag-icons/flags/4x3/'+code+'.svg',join(output,'flags',code+'.svg'))
copyFileSync('node_modules/flag-icons/LICENSE',join(output,'flags','LICENSE.txt'))
const garden = createHash('sha256').update(readFileSync(join(output,'garden.css'))).update(readFileSync(join(output,'garden.js'))).digest('hex').slice(0,12)
for(const ext of ['css','js'])copyFileSync(join(output,'garden.'+ext),join(output,'garden-'+garden+'.'+ext))
// The router's sample icons are never shown, so they are left out.
rmSync(join(output, 'assets/node_modules/expo-router'), { recursive: true, force: true })
rmSync(join(output, 'metadata.json'), { force: true })
// PDF.js loads on demand in Convert, with a same-origin worker.
mkdirSync(join(output, 'pdf'), { recursive: true })
for (const file of ['pdf.min', 'pdf.worker.min']) copyFileSync('node_modules/pdfjs-dist/build/' + file + '.mjs', join(output, 'pdf', file + '.js'))
writeFileSync(join(output, 'pdf/start.js'), "import * as pdf from './pdf.min.js'\npdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.js',import.meta.url).href\nglobalThis.eavesPDF=pdf")
copyFileSync('node_modules/pdf-lib/dist/pdf-lib.min.js', join(output, 'pdf/write.js'))
copyFileSync('node_modules/pdf-lib/LICENSE.md', join(output, 'pdf/pdf-lib-LICENSE.md'))
copyFileSync('node_modules/pdfjs-dist/LICENSE', join(output, 'pdf/LICENSE.txt'))
// The street map engine is served as plain files, because its worker has to load from our own address. Named .js so every web server sends them as scripts.
mkdirSync(join(output, 'map'), { recursive: true })
for (const name of ['maplibre-gl', 'maplibre-gl-worker', 'maplibre-gl-shared'])
  writeFileSync(join(output, 'map', name + '.js'), readFileSync('node_modules/maplibre-gl/dist/' + name + '.mjs', 'utf8').replace(/(maplibre-gl(?:-worker|-shared)?)\.mjs/g, '$1.js').replace(/\n\/\/# sourceMappingURL=.*/, ''))
writeFileSync(join(output, 'map/maplibre-gl.css'), readFileSync('node_modules/maplibre-gl/dist/maplibre-gl.css', 'utf8'))
writeFileSync(join(output, 'map/start.js'), "import * as engine from './maplibre-gl.js'\nengine.setWorkerUrl(new URL('./maplibre-gl-worker.js', import.meta.url).href)\nglobalThis.eavesMap = engine\ndispatchEvent(new Event('eaves-map'))\n")
// The hand tracker for the Signs page, also served from our own address. Google's build sends usage logs, so that part is switched off here.
mkdirSync(join(output, 'hands'), { recursive: true })
const kit = readFileSync('node_modules/@mediapipe/tasks-vision/vision_bundle.mjs', 'utf8'), LOG = 'flush(t,e){if(this.error)'
if (kit.split(LOG).length !== 2) throw new Error('The hand tracker changed. Check how it logs before shipping it.')
writeFileSync(join(output, 'hands/vision.js'), kit.replace(LOG, 'flush(t,e){return this.j=[],void t?.();if(this.error)').replace(/\n\/\/# sourceMappingURL=.*/, ''))
writeFileSync(join(output, 'hands/start.js'), "import * as kit from './vision.js'\nglobalThis.eavesHands = kit\ndispatchEvent(new Event('eaves-hands'))\n")
for (const name of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) copyFileSync('node_modules/@mediapipe/tasks-vision/wasm/' + name, join(output, 'hands', name))
copyFileSync('assets/hand/hand_landmarker.task', join(output, 'hands/hand_landmarker.task'))
const walk = d => readdirSync(d).flatMap(n => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]))
let html = readFileSync(join(output, 'index.html'), 'utf8')
html = html.replace('</head>', `  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' data: ${base==='/eaves' && process.env.EAVES_LOCAL_GATEWAY==='1'?'http://127.0.0.1:'+(process.env.EXPO_PUBLIC_LOCAL_PORT||48163):''} ${process.env.EXPO_PUBLIC_API_ORIGIN || 'https://eaves-main.vercel.app'} https://nominatim.openstreetmap.org; script-src 'self' 'wasm-unsafe-eval'; frame-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'">
  <meta name="referrer" content="no-referrer">
  <meta name="description" content="Hear it. Understand it. Speak it.">
  <link rel="manifest" href="${base}/manifest.webmanifest">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black">
  <meta name="apple-mobile-web-app-title" content="Eaves">
  <link rel="apple-touch-icon" href="${base}/apple-touch-icon.png">
  <link rel="stylesheet" href="${base}/garden-${garden}.css">
  <script src="${base}/garden-${garden}.js" defer></script>
  <script src="${base}/register.js" defer></script>
</head>`)
writeFileSync(join(output, 'index.html'), html)
writeFileSync(join(output, '404.html'), html) // GitHub Pages serves this for deep links
writeFileSync(join(output, 'register.js'), `window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.eavesInstall = e; window.dispatchEvent(new Event('eaves-install')) });
if (window.self === window.top && 'serviceWorker' in navigator) navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/' }).then(reg => {
  if (!reg) return
  const offer = worker => {
    if (!worker || !navigator.serviceWorker.controller) return
    if (location.hostname === 'localhost') { worker.postMessage('update'); return }
    const b = document.createElement('button')
    b.textContent = 'A new version of Eaves is ready. Tap to update.'
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);bottom:calc(92px + env(safe-area-inset-bottom));z-index:30;min-height:44px;padding:10px 18px;border:1px solid #FFFFFF2E;border-radius:14px;background:#151620;color:#fff;font:500 15px Urbanist_500Medium;cursor:pointer'
    b.onclick = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); worker.postMessage('update') }
    document.body.appendChild(b)
  }
  if (reg.waiting) offer(reg.waiting)
  reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', e => { if (e.target.state === 'installed') offer(e.target) }))
}).catch(() => {}) // Some browsers refuse this. Eaves then works as an ordinary page.\n`)
// The reader, its language files and the hand tracker are large, so they are cached only once used.
const files = walk(output).map(f => relative(output, f).replaceAll('\\', '/'))
  .filter(f => !f.endsWith('.mp4') && !f.startsWith('ocr/') && !f.startsWith('pdf/') && !f.startsWith('hands/') && !f.startsWith('voices/') && !f.startsWith('install/') && !['sw.js', 'metadata.json'].includes(f))
const version = createHash('sha256').update(files.map(f => f + createHash('sha1').update(readFileSync(join(output, f))).digest('hex')).join()).digest('hex').slice(0, 10)
writeFileSync(join(output, 'sw.js'), `const CACHE = 'eaves-${version}', OCR = 'eaves-ocr-1', HANDS = 'eaves-hands-1.5.0', BASE = '${base}/'
const FILES = ${JSON.stringify([`${base}/`, ...files.map(f => `${base}/${f}`)])}
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('eaves-') && k !== CACHE && k !== OCR && k !== HANDS).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting() })
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(() => caches.match(BASE)))
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    const keep = url.pathname.startsWith(BASE + 'ocr/') ? OCR : url.pathname.startsWith(BASE + 'hands/') ? HANDS : ''
    if (res.ok && keep) { const copy = res.clone(); caches.open(keep).then(c => c.put(e.request, copy)) }
    return res
  })))
})
`)
console.log(`PWA ready: ${files.length} files cached, base "${base || '/'}"`)
