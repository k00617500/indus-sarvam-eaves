import { demoAccount } from './account'
/** Follows the keyboard for the whole page, so no box has to be selected first. */
export function onKeys(run: (key: string) => void) {
  // A tapped number keeps the focus, and Enter would type it again. Moving with Tab still works as usual.
  let tapped = false
  const tap = () => { tapped = true }
  const press = (e: KeyboardEvent) => {
    if (e.key === 'Tab') tapped = false
    if (tapped && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); return }
    if (e.ctrlKey || e.metaKey || e.altKey || (e.repeat && e.key !== 'Backspace')) return
    if (/^\d$/.test(e.key) || e.key === 'Backspace') { e.preventDefault(); run(e.key) }
  }
  const paste = (e: ClipboardEvent) => { const d = e.clipboardData?.getData('text').trim() ?? ''; if (/^\d{4}$/.test(d)) [...d].forEach(run) }
  document.addEventListener('pointerdown', tap, true); document.addEventListener('keydown', press, true); document.addEventListener('paste', paste)
  return () => { document.removeEventListener('pointerdown', tap, true); document.removeEventListener('keydown', press, true); document.removeEventListener('paste', paste) }
}
/** Lasts until the tab closes, so a refresh does not ask again. */
const KEY = 'eaves-open'
/** Names the account that was unlocked, so opening a demo never unlocks the person's own. */
const who = () => demoAccount() || 'own'
export const stayOpen = (yes: boolean) => { try { if (yes) sessionStorage.setItem(KEY, who()); else sessionStorage.removeItem(KEY) } catch { /* Private windows ask again. */ } }
export const isOpen = () => { try { return sessionStorage.getItem(KEY) === who() } catch { return false } }
