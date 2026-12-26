/** Which account this browser shows: the person's own, or one of the demo accounts. Each has a store of its own. */
const KEY = 'eaves-account'
/** The PIN of the demo account that is open, or an empty string for the person's own. */
export const demoAccount = () => { try { const v = localStorage.getItem(KEY) ?? ''; return /^\d{4}$/.test(v) ? v : '' } catch { return '' } }
/** A full load, so nothing of one account stays in memory for the other. */
function go(pin: string, to: string) {
  try {
    if (pin) localStorage.setItem(KEY, pin); else localStorage.removeItem(KEY)
    // Whoever picked a demo account has just typed or chosen its PIN, so it is not asked a second time.
    if (pin) sessionStorage.setItem('eaves-open', '1'); else sessionStorage.removeItem('eaves-open')
  } catch { return }
  location.assign(location.pathname.replace(/\/(start|app)(\/.*)?$/, '').replace(/\/$/, '') + to)
}
export const enterDemo = (pin: string) => go(pin, '/app')
export const leaveDemo = () => go('', '/start')
