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
  [data-fx=tilt]:hover { transform: translateY(-5px) perspective(1100px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition-duration: .12s }
}
[data-fx=glass] { backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px) }
[data-fx=swipe] { touch-action: pan-y; cursor: grab; user-select: none }
[data-fx=swipe]:active { cursor: grabbing }
[data-fx=ticker] { display: flex; flex-direction: row; width: max-content; animation: eaves-ticker 60s linear infinite }
[data-fx=ticker]:hover { animation-play-state: paused }
@keyframes eaves-ticker { to { transform: translateX(-50%) } }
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
#eaves-ring { position: fixed; left: 0; top: 0; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%; border: 1.5px solid #8E9BFF; pointer-events: none; z-index: 99; opacity: 0; transition: opacity .2s, width .2s, height .2s, margin .2s, background-color .2s }
#eaves-ring[data-on] { opacity: .8 }
#eaves-ring[data-big] { width: 50px; height: 50px; margin: -25px 0 0 -25px; background: #8E9BFF1F }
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
  // A ring follows the mouse and opens over anything that can be pressed.
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return
  const ring = document.createElement('div')
  ring.id = 'eaves-ring'; ring.setAttribute('aria-hidden', 'true')
  document.body.appendChild(ring)
  let tx = 0, ty = 0, rx = 0, ry = 0, going = 0
  const follow = () => {
    rx += (tx - rx) * .2; ry += (ty - ry) * .2
    ring.style.transform = `translate(${rx}px, ${ry}px)`
    going = Math.abs(tx - rx) + Math.abs(ty - ry) > .3 ? requestAnimationFrame(follow) : 0
  }
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || still.matches) return
    tx = e.clientX; ty = e.clientY
    if (!ring.hasAttribute('data-on')) { rx = tx; ry = ty; ring.setAttribute('data-on', '') }
    const over = e.target instanceof Element ? e.target : null
    ring.toggleAttribute('data-big', !!over?.closest('[role=button],[role=link],[role=checkbox],[role=slider]'))
    if (over?.closest('input,textarea,iframe')) ring.removeAttribute('data-on')
    if (!going) going = requestAnimationFrame(follow)
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => ring.removeAttribute('data-on'))
}
