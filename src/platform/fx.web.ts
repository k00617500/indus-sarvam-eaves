const CSS = `
[role=button], [role=link], [role=checkbox] { cursor: pointer; transition: transform .18s ease, background-color .2s ease, opacity .2s ease }
@media (hover:hover) {
  [role=button]:not([aria-disabled=true]):hover, [role=link]:hover, [role=checkbox]:hover { opacity: .82 !important }
}
[role=button]:not([aria-disabled=true]):active, [role=link]:active { transform: scale(.975); transition-duration: .08s }
[aria-disabled=true] { cursor: default }
:focus-visible, input:focus, textarea:focus { outline: 2px solid #8172fa !important; outline-offset: 2px }
input, textarea { transition: border-color .2s ease }
input:hover, textarea:hover { border-color: #9a9a94 !important }
[data-fx=glass] { backdrop-filter: blur(24px) saturate(1.35); -webkit-backdrop-filter: blur(24px) saturate(1.35) }
[data-fx=swipe] { touch-action: pan-y; cursor: grab; user-select: none }
[data-fx=swipe]:active { cursor: grabbing }
[data-fx=ticker] { display: flex; flex-direction: row; width: max-content; animation: eaves-ticker 60s linear infinite }
[data-fx=ticker]:hover { animation-play-state: paused }
@keyframes eaves-ticker { to { transform: translateX(-50%) } }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important }
  [role=button]:active, [role=link]:active { transform: none !important }
}
`

export function installEffects() {
  if (typeof document === 'undefined' || document.getElementById('eaves-effects')) return
  const style = document.createElement('style')
  style.id = 'eaves-effects'
  style.textContent = CSS
  document.head.appendChild(style)
}
