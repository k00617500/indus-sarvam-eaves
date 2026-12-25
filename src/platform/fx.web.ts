const SPRING = 'cubic-bezier(.3,1.4,.5,1)'
const CSS = `
html { scroll-behavior: smooth }
[role=button], [role=link], [role=checkbox] { cursor: pointer; transition: transform .28s ${SPRING}, background-color .2s ease, opacity .2s ease, filter .2s ease }
[role=button]:not([aria-disabled=true]):hover { transform: translateY(-2px); filter: brightness(.96) }
[role=link]:hover, [role=checkbox]:hover { transform: translateX(2px) }
[role=button]:not([aria-disabled=true]):active, [role=link]:active, [role=checkbox]:active { transform: scale(.95); transition-duration: .08s }
[aria-disabled=true] { cursor: default }
:focus-visible { outline: 2px solid #e8650f; outline-offset: 2px }
input, textarea { transition: border-color .2s ease }
input:hover, textarea:hover { border-color: #9a9a94 !important }
input:focus, textarea:focus { outline: none; border-color: #e8650f !important }
[data-fx=card] { transition: border-color .25s ease }
[data-fx=card]:hover { border-color: rgba(120,120,112,.45) !important }
[data-fx=glass] { backdrop-filter: blur(16px) saturate(1.4); -webkit-backdrop-filter: blur(16px) saturate(1.4) }
[data-fx=swipe] { touch-action: pan-y; cursor: grab; user-select: none }
[data-fx=swipe]:active { cursor: grabbing }
[data-fx=swipe] input, [data-fx=swipe] textarea { user-select: text; cursor: text }
[data-fx=ticker] { display: flex; flex-direction: row; width: max-content; animation: eaves-ticker 60s linear infinite }
[data-fx=ticker]:hover { animation-play-state: paused }
@keyframes eaves-ticker { to { transform: translateX(-50%) } }
[data-fx=chips] { scrollbar-width: none }
[data-fx=chips]::-webkit-scrollbar { display: none }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto }
  *, *::before, *::after { transition: none !important; animation: none !important }
  [role=button]:hover, [role=link]:hover, [role=checkbox]:hover { transform: none !important }
}
`

let done = false
export function installEffects() {
  if (done || typeof document === 'undefined') return
  done = true
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.appendChild(style)
}
