const CSS = `
:root { color-scheme: dark; background: #000 }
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
}
[data-fx=glass] { backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px) }
[data-fx=swipe] { touch-action: pan-y; cursor: grab; user-select: none }
[data-fx=swipe]:active { cursor: grabbing }
[data-fx=ticker] { display: flex; flex-direction: row; width: max-content; animation: eaves-ticker 60s linear infinite }
[data-fx=ticker]:hover { animation-play-state: paused }
@keyframes eaves-ticker { to { transform: translateX(-50%) } }
/* A page that scrolls without a bar beside it */
[data-bare] { scrollbar-width: none; overflow-x: hidden !important }
[data-bare]::-webkit-scrollbar { display: none }
* { scrollbar-width: thin; scrollbar-color: #3A3C50 transparent }
/* Map bubbles */
.eaves-pin { all: unset; box-sizing: border-box; display: grid; justify-items: center; cursor: pointer; font-family: Urbanist_500Medium, system-ui; filter: drop-shadow(0 3px 6px #0008) }
.eaves-pin .face { box-sizing: border-box; position: relative; min-width: 46px; height: 46px; padding: 0 11px; display: grid; place-items: center; border-radius: 23px; border: 3px solid #fff; background: #0E0F13; color: #fff; font-size: 14px; white-space: nowrap; transition: transform .18s }
.eaves-pin .face::after { content: ''; position: absolute; left: 50%; bottom: -9px; margin-left: -6px; border: 6px solid transparent; border-top-color: #fff; border-bottom: 0 }
.eaves-pin img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 50% }
.eaves-pin .name { margin-top: 11px; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #fff; font-size: 13px; line-height: 16px; text-shadow: 0 0 3px #000, 0 0 3px #000, 0 1px 4px #000 }
.eaves-pin:hover .face, .eaves-pin:focus-visible .face, .eaves-pin[data-chosen] .face { transform: scale(1.14) translateY(-3px) }
.eaves-pin:focus-visible .face { outline: 3px solid #DFFA56; outline-offset: 2px }
.eaves-pin[data-chosen] { z-index: 2 }
.eaves-pin[data-chosen] .face, .eaves-pin[data-kind=me] .face { border-color: #DFFA56 }
.eaves-pin[data-chosen] .face::after, .eaves-pin[data-kind=me] .face::after { border-top-color: #DFFA56 }
.eaves-pin[data-kind=spot] .face { background: #6C4DF6; font-size: 20px; padding: 0 }
.eaves-pin[data-kind=post] .face { background: #E2447F; padding: 0 }
.eaves-pin[data-kind=many] .face { background: #DFFA56; color: #12160A; font-size: 17px }
.eaves-pin[data-kind=me]::before { content: ''; position: absolute; top: 0; width: 46px; height: 46px; border-radius: 50%; background: #DFFA56; animation: eaves-here 2s ease-out infinite }
@keyframes eaves-here { from { transform: scale(1); opacity: .5 } to { transform: scale(2.1); opacity: 0 } }
@media (prefers-reduced-motion: reduce) { .eaves-pin[data-kind=me]::before { animation: none; opacity: 0 } }
.maplibregl-ctrl-attrib { font: 12px system-ui }
/* Scanning light */
@keyframes scan { 0%, 100% { top: 0 } 50% { top: calc(100% - 3px) } }
[data-scan=on]::before { content: ''; position: absolute; z-index: 1; left: 0; right: 0; height: 3px; background: #DFFA56; animation: scan 2.4s ease-in-out infinite }
[data-scan=on]::after { content: ''; position: absolute; inset: 14px; pointer-events: none; --b: #FFFFFFD9; background:
  linear-gradient(var(--b) 0 0) 0 0/26px 2px, linear-gradient(var(--b) 0 0) 0 0/2px 26px, linear-gradient(var(--b) 0 0) 100% 0/26px 2px, linear-gradient(var(--b) 0 0) 100% 0/2px 26px,
  linear-gradient(var(--b) 0 0) 0 100%/26px 2px, linear-gradient(var(--b) 0 0) 0 100%/2px 26px, linear-gradient(var(--b) 0 0) 100% 100%/26px 2px, linear-gradient(var(--b) 0 0) 100% 100%/2px 26px; background-repeat: no-repeat }
/* Arrow relay */
@keyframes relay { 0% { transform: none } 49% { transform: translateX(115%) } 50% { transform: translateX(-115%) } 100% { transform: none } }
/* Letter roll */
[data-act=word] { display: inline-block; overflow: hidden; vertical-align: bottom; line-height: 1.4 }
[data-act=letter] { display: inline-block; text-shadow: 0 1.4em currentColor; transition: transform .38s cubic-bezier(.3,.9,.3,1) }
${[...Array(12)].map((_, i) => `[data-act=letter]:nth-child(${i + 1}) { transition-delay: ${i * 18}ms }`).join('\n')}
/* Square fill */
[data-act=fill] { position: relative; overflow: hidden; isolation: isolate }
[data-act=fill]::before { content: ''; position: absolute; z-index: -1; left: var(--fx, 50%); top: var(--fy, 50%); width: 220%; aspect-ratio: 1; background: #8E9BFF47; transform: translate(-50%,-50%) scale(0); transition: transform .5s cubic-bezier(.2,.8,.2,1) }
/* Tracing line */
@property --turn { syntax: '<angle>'; inherits: false; initial-value: 0deg }
[data-act=trace], [data-act=brackets] { position: relative }
[data-act=trace]::before { content: ''; position: absolute; inset: -1px; border-radius: inherit; padding: 1.5px; pointer-events: none; opacity: 0; transition: opacity .3s; background: conic-gradient(from var(--turn), transparent 62%, #FF7DAE 82%, #FFC2A8 97%, transparent); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0) }
@keyframes trace { to { --turn: 360deg } }
/* Brackets */
[data-act=brackets]::before { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: inset .3s cubic-bezier(.2,.9,.2,1), opacity .2s; --b: #A9B8FF; background:
  linear-gradient(var(--b) 0 0) 0 0/18px 2px, linear-gradient(var(--b) 0 0) 0 0/2px 18px, linear-gradient(var(--b) 0 0) 100% 0/18px 2px, linear-gradient(var(--b) 0 0) 100% 0/2px 18px,
  linear-gradient(var(--b) 0 0) 0 100%/18px 2px, linear-gradient(var(--b) 0 0) 0 100%/2px 18px, linear-gradient(var(--b) 0 0) 100% 100%/18px 2px, linear-gradient(var(--b) 0 0) 100% 100%/2px 18px; background-repeat: no-repeat }
/* To sent */
@keyframes sent { 0% { transform: translateY(70%); opacity: 0 } 60% { transform: translateY(-8%) } 100% { transform: none; opacity: 1 } }
[data-act=sent] { animation: sent .45s cubic-bezier(.2,.9,.3,1) }
/* Pen underline */
[data-act=pen] { position: relative }
[data-act=pen]::after { content: ''; position: absolute; left: 14px; right: 14px; bottom: 6px; height: 8px; background: currentColor; background: #8E9BFF; clip-path: inset(0 100% 0 0); transition: clip-path .45s cubic-bezier(.3,.7,.2,1); mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 8' preserveAspectRatio='none'%3E%3Cpath d='M1 5C18 1 30 7 48 4S80 2 99 5' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E") 0 0/100% 100% no-repeat }
/* Words that come into focus */
@keyframes develop { from { filter: blur(12px); opacity: 0 } to { filter: none; opacity: 1 } }
[data-act=develop] { display: inline-block; animation: develop .7s ease both }
${[...Array(6)].map((_, i) => `[data-act=develop]:nth-child(${i + 1}) { animation-delay: ${i * 90}ms }`).join('\n')}
@media (hover:hover) {
  :is([role=button],[role=link]):hover [data-act=relay] > * { animation: relay .42s cubic-bezier(.5,.1,.2,1) }
  [role=button]:not([aria-disabled=true]):hover [data-act=letter] { transform: translateY(-1.4em) }
  [data-act=fill]:not([aria-disabled=true]):hover::before { transform: translate(-50%,-50%) scale(1) }
  :is([data-act=trace]:hover, :focus-visible [data-act=trace])::before { opacity: 1; animation: trace 2.2s linear infinite }
  :is([data-act=brackets]:hover, :focus-visible [data-act=brackets])::before { opacity: 1; inset: 10px }
  [data-act=pen]:hover::after { clip-path: inset(0) }
}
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
  // The light on a card follows the pointer.
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    const card = (e.target as Element | null)?.closest?.<HTMLElement>('[data-fx=card],[data-fx=tilt]')
    if (!card) return
    const box = card.getBoundingClientRect(), x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height
    card.style.setProperty('--mx', `${x * 100}%`); card.style.setProperty('--my', `${y * 100}%`)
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
  document.addEventListener('pointerover', e => {
    const fill = (e.target as Element | null)?.closest?.<HTMLElement>('[data-act=fill]')
    if (!fill || fill.contains(e.relatedTarget as Node | null)) return
    const box = fill.getBoundingClientRect()
    fill.style.setProperty('--fx', `${e.clientX - box.left}px`); fill.style.setProperty('--fy', `${e.clientY - box.top}px`)
  }, { passive: true })
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  // The highlight hops from the old choice to the new one.
  document.addEventListener('click', e => {
    const group = (e.target as Element | null)?.closest?.<HTMLElement>('[data-act=hop]')
    const old = group?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!group || !old || still.matches) return
    const a = old.getBoundingClientRect(), color = getComputedStyle(old).backgroundColor
    setTimeout(() => {
      const now = group.querySelector<HTMLElement>('[aria-pressed=true]')
      if (!now || now === old) return
      const b = now.getBoundingClientRect(), ghost = document.createElement('div')
      ghost.style.cssText = `position:fixed;left:0;top:0;z-index:98;pointer-events:none;border-radius:24px;background:${color}`
      document.body.appendChild(ghost)
      const at = (r: DOMRect, up = 0) => ({ transform: `translate(${r.left}px, ${r.top - up}px)`, width: `${r.width}px`, height: `${r.height}px` })
      const half = new DOMRect((a.left + b.left) / 2, (a.top + b.top) / 2, (a.width + b.width) / 2, a.height)
      ghost.animate([{ ...at(a), opacity: .9 }, { ...at(half, 16), opacity: .75 }, { ...at(b), opacity: 0 }], { duration: 340, easing: 'ease-out' }).onfinish = () => ghost.remove()
    }, 40)
  }, true)
}
