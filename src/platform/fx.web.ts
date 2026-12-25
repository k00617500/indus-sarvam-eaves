const CSS = `
[role=button], [role=link], [role=checkbox] { cursor: pointer; transition: transform .18s ease, background-color .2s ease, opacity .2s ease }
@media (hover:hover) {
  [role=button]:not([aria-disabled=true]):hover, [role=link]:hover, [role=checkbox]:hover { filter: brightness(1.14); transform: translateY(-1px) }
}
[role=button]:not([aria-disabled=true]):active, [role=link]:active { transform: scale(.975); transition-duration: .08s }
[aria-disabled=true] { cursor: default }
:focus-visible, input:focus, textarea:focus { outline: 2px solid #8172fa !important; outline-offset: 2px }
input, textarea { transition: border-color .2s ease }
input:hover, textarea:hover { border-color: #9a9a94 !important }
[data-fx=card]::after, [data-fx=tilt]::after { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity .35s ease; background: radial-gradient(260px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,.13), transparent) }
[data-fx=tilt] { transition: transform .35s cubic-bezier(.2,.8,.2,1) }
@media (hover:hover) {
  [data-fx=card]:hover::after, [data-fx=tilt]:hover::after { opacity: 1 }
  [data-fx=tilt]:hover { transform: perspective(1100px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition-duration: .12s }
}
[data-fx=glass] { backdrop-filter: blur(24px) saturate(1.35); -webkit-backdrop-filter: blur(24px) saturate(1.35) }
[data-fx=swipe] { touch-action: pan-y; cursor: grab; user-select: none }
[data-fx=swipe]:active { cursor: grabbing }
[data-fx=ticker] { display: flex; flex-direction: row; width: max-content; animation: eaves-ticker 60s linear infinite }
[data-fx=ticker]:hover { animation-play-state: paused }
@keyframes eaves-ticker { to { transform: translateX(-50%) } }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important }
  [role=button], [role=link], [data-fx=tilt] { transform: none !important }
}
`

export function installEffects() {
  if (typeof document === 'undefined' || document.getElementById('eaves-effects')) return
  const style = document.createElement('style')
  style.id = 'eaves-effects'
  style.textContent = CSS
  document.head.appendChild(style)
  // The light on a card follows the pointer, and coloured cards lean toward it a little.
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    const card = (e.target as Element | null)?.closest?.<HTMLElement>('[data-fx=card],[data-fx=tilt]')
    if (!card) return
    const box = card.getBoundingClientRect(), x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height
    card.style.setProperty('--mx', `${x * 100}%`); card.style.setProperty('--my', `${y * 100}%`)
    card.style.setProperty('--rx', `${(.5 - y) * 4}deg`); card.style.setProperty('--ry', `${(x - .5) * 4}deg`)
  }, { passive: true })
  // A mouse can pull any sideways row along, the way a finger does.
  let row: HTMLElement | null = null, from = 0, start = 0, moved = false
  document.addEventListener('pointerdown', e => {
    moved = false; row = null
    if (e.pointerType !== 'mouse' || e.button || !(e.target instanceof Element) || e.target.closest('input,textarea')) return
    for (let el: Element | null = e.target; el; el = el.parentElement) {
      if (!(el instanceof HTMLElement) || el.scrollWidth <= el.clientWidth + 4) continue
      if (/auto|scroll/.test(getComputedStyle(el).overflowX)) { row = el; from = e.clientX; start = el.scrollLeft; return }
    }
  })
  document.addEventListener('pointermove', e => {
    if (!row) return
    if (!(e.buttons & 1)) { row.style.scrollSnapType = ''; row = null; return }
    if (Math.abs(e.clientX - from) > 6) moved = true
    if (moved) { row.style.scrollSnapType = 'none'; row.scrollLeft = start - (e.clientX - from) }
  }, { passive: true })
  document.addEventListener('pointerup', () => { if (row) row.style.scrollSnapType = ''; row = null })
  // Letting go after a pull must not open the card under the pointer.
  document.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }, true)
}
