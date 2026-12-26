import { useEffect, useState } from 'react'

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
declare global { interface Window { eavesInstall?: Prompt } }
/** register.js catches the browser's offer, because it can arrive before the app has loaded. */
export function useInstall(): { how: string[]; install: (() => void) | null; done: boolean } {
  const [, tick] = useState(0)
  const [done, setDone] = useState(() => matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone)
  useEffect(() => {
    const f = () => tick(n => n + 1), yes = () => { window.eavesInstall = undefined; setDone(true) }
    window.addEventListener('eaves-install', f); window.addEventListener('appinstalled', yes)
    return () => { window.removeEventListener('eaves-install', f); window.removeEventListener('appinstalled', yes) }
  }, [])
  const ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const how = done ? ['Eaves is already installed. Open it from your home screen or apps.']
    : ios ? ['Tap the Share button, the square with an arrow. In newer Safari it is behind the ••• button.', 'Scroll down and tap Add to Home Screen.', 'Tap Add. Eaves appears with your other apps.']
    : /android/i.test(ua) ? ['Open the browser menu, the three dots.', 'Tap Install app or Add to Home screen.', 'Confirm. Eaves appears with your other apps.']
    : /firefox/i.test(ua) ? ['Firefox on a computer cannot install web apps.', 'Open this page in Chrome or Edge, then choose Install Eaves.']
    : /safari/i.test(ua) && !/chrome|chromium|edg/i.test(ua) ? ['In the menu bar, open File.', 'Choose Add to Dock.', 'Eaves opens in its own window.']
    : ['Look for the install icon at the right end of the address bar.', 'Or open the browser menu and choose Install Eaves, under Save and share in Chrome or Apps in Edge.']
  const offer = window.eavesInstall
  return { how, done, install: offer ? () => { void offer.prompt(); void offer.userChoice.then(c => { if (c.outcome === 'accepted') setDone(true) }); window.eavesInstall = undefined; tick(n => n + 1) } : null }
}
