import { useEffect, useState } from 'react'

type Prompt = Event & { prompt: () => Promise<void> }
let saved: Prompt | null = null
const listeners = new Set<() => void>()
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); saved = e as Prompt; listeners.forEach(f => f()) })

export function useInstall() {
  const [, tick] = useState(0)
  useEffect(() => { const f = () => tick(n => n + 1); listeners.add(f); return () => void listeners.delete(f) }, [])
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  const how = matchMedia('(display-mode: standalone)').matches ? 'Eaves is already installed.'
    : ios ? 'In Safari, tap Share, then Add to Home Screen.'
    : 'In Chrome or Edge, open the menu and choose Install app (or Add to Home screen).'
  return { how, install: saved ? () => { void saved!.prompt(); saved = null; listeners.forEach(f => f()) } : null }
}
