const SPRING = 'cubic-bezier(.3,1.4,.5,1)'
const CSS = `
html { scroll-behavior: smooth }
[role=button], [role=link], [role=checkbox] { cursor: pointer; transition: transform .28s ${SPRING}, box-shadow .28s ease, background-color .2s ease, opacity .2s ease, filter .2s ease }
[role=button]:not([aria-disabled=true]):hover { transform: translateY(-2px); box-shadow: 0 12px 24px -16px rgba(0,0,0,.45); filter: brightness(1.04) }
[role=link]:hover, [role=checkbox]:hover { transform: translateX(2px) }
[role=button]:not([aria-disabled=true]):active, [role=link]:active, [role=checkbox]:active { transform: scale(.95); transition-duration: .08s }
[aria-disabled=true] { cursor: default }
:focus-visible { outline: 2px solid #e8650f; outline-offset: 2px }
input, textarea { transition: box-shadow .2s ease, border-color .2s ease }
input:hover, textarea:hover { border-color: #9a9a94 !important }
input:focus, textarea:focus { outline: none; box-shadow: 0 0 0 4px rgba(232,101,15,.22) }
[data-fx=card] { transition: transform .35s ${SPRING}, box-shadow .35s ease, border-color .35s ease }
[data-fx=card]:hover { box-shadow: 0 22px 44px -30px rgba(0,0,0,.5); border-color: rgba(232,101,15,.45) !important }
[data-fx=glow] { transform: perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)); transition: transform .25s ease, box-shadow .35s ease; position: relative }
[data-fx=glow]:hover { box-shadow: 0 30px 60px -30px rgba(0,0,0,.65) }
[data-fx=glow]::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0; transition: opacity .3s; background: radial-gradient(260px circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,.16), transparent 65%) }
[data-fx=glow]:hover::after { opacity: 1 }
[data-fx=glass] { backdrop-filter: blur(16px) saturate(1.4); -webkit-backdrop-filter: blur(16px) saturate(1.4) }
[data-fx=swipe] { touch-action: pan-y; cursor: grab; user-select: none }
[data-fx=swipe]:active { cursor: grabbing }
[data-fx=ticker] { display: flex; flex-direction: row; width: max-content; animation: eaves-ticker 60s linear infinite }
[data-fx=ticker]:hover { animation-play-state: paused }
@keyframes eaves-ticker { to { transform: translateX(-50%) } }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto }
  *, *::before, *::after { transition: none !important; animation: none !important }
  [data-fx=glow], [role=button]:hover, [role=link]:hover, [role=checkbox]:hover { transform: none !important }
}
`

let done = false
export function installEffects() {
  if (done || typeof document === 'undefined') return
  done = true
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.appendChild(style)
  // Lit cards lean toward the pointer and carry a soft light under it. Mouse only, so touch never wobbles.
  const glow = (e: Event) => (e.target as Element | null)?.closest?.('[data-fx=glow]') as HTMLElement | null
  document.addEventListener('pointermove', e => {
    const el = e.pointerType === 'mouse' ? glow(e) : null
    if (!el) return
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`)
    el.style.setProperty('--rx', `${(0.5 - y) * 5}deg`); el.style.setProperty('--ry', `${(x - 0.5) * 5}deg`)
  }, { passive: true })
  document.addEventListener('pointerout', e => {
    const el = glow(e)
    if (el && !el.contains(e.relatedTarget as Node)) { el.style.removeProperty('--rx'); el.style.removeProperty('--ry') }
  }, { passive: true })
}
