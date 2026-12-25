import { useSyncExternalStore } from 'react'

const query = () => matchMedia('(prefers-reduced-motion: reduce)')
const listen = (changed: () => void) => { const q = query(); q.addEventListener('change', changed); return () => q.removeEventListener('change', changed) }
/** Follows the system setting, including changes made while the page is open. */
export const useReducedMotion = () => useSyncExternalStore(listen, () => query().matches, () => false)
