/** Which account this browser shows: the person's own, or the demo with its sample progress. The two have separate stores. */
const KEY = 'eaves-account'
export const demoAccount = () => { try { return localStorage.getItem(KEY) === 'demo' } catch { return false } }
/** A full load, so nothing of one account stays in memory for the other. The PIN is asked again. */
function go(demo: boolean, to: string) {
  try { if (demo) localStorage.setItem(KEY, 'demo'); else localStorage.removeItem(KEY); sessionStorage.removeItem('eaves-open') } catch { return }
  location.assign(location.pathname.replace(/\/(start|app)(\/.*)?$/, '').replace(/\/$/, '') + to)
}
export const enterDemo = () => go(true, '/app')
export const leaveDemo = () => go(false, '/start')
