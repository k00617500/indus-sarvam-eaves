/** Which account this browser shows: the person's own, or one of the demo accounts. Each has a store of its own. */
const KEY = 'eaves-account'
// The choice belongs to this tab and is read once per page load. Another tab leaving or opening a demo must never
// change where this one saves, or open the person's own account without its PIN.
const here = (() => { try { const v = sessionStorage.getItem(KEY) ?? ''; return /^\d{4}$/.test(v) ? v : '' } catch { return '' } })()
/** The PIN of the demo account that is open, or an empty string for the person's own. */
export const demoAccount = () => here
/** A full load, so nothing of one account stays in memory for the other. */
function go(pin: string, to: string) {
  try {
    if (pin) sessionStorage.setItem(KEY, pin); else sessionStorage.removeItem(KEY)
    // Whoever picked a demo account has just typed or chosen its PIN, so it is not asked a second time.
    if (pin) sessionStorage.setItem('eaves-open', '1'); else sessionStorage.removeItem('eaves-open')
  } catch { return }
  // The app's own base, not the current address: a demo PIN can be typed on any page.
  location.assign((process.env.EXPO_BASE_URL ?? '') + to)
}
export const enterDemo = (pin: string) => go(pin, '/app')
export const leaveDemo = () => go('', '/start')
