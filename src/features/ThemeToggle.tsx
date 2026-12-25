import { useIsDark } from '../design/theme'
import { IconButton } from '../design/ui'
import { useApp } from '../state'

/** One tap between light and dark. "Follow the system" stays available in Profile. */
export function ThemeToggle() {
  const app = useApp()
  const dark = useIsDark()
  return <IconButton icon={dark ? 'sun' : 'moon'} label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    onPress={() => crossfade(() => app.update(() => ({ theme: dark ? 'light' : 'dark' })))} />
}

/** Browsers that can fade the whole page between the two looks do; others just switch. */
function crossfade(change: () => void) {
  const doc = (globalThis as { document?: { startViewTransition?: (cb: () => Promise<void>) => unknown } }).document
  const still = (globalThis as { matchMedia?: (q: string) => { matches: boolean } }).matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!doc?.startViewTransition || still) return change()
  doc.startViewTransition(() => new Promise(done => { change(); setTimeout(done, 60) }))
}
