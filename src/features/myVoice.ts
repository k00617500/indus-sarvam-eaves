import { useSyncExternalStore } from 'react'
import { canVoice, sarvamCode } from '../core/support'
import { dropItem, loadItem, saveItem } from '../platform/storage'
import { enrolVoice, myVoice } from '../providers/sarvam'

/** The person's own voice. The recordings stay on this device and are sent only to make speech. */
export interface Own { sample: string; consent: string; seconds: number; at: number; /** Used when something is read aloud. */ on: boolean; /** Sarvam made speech with it: English and Indian languages. */ sarvam: boolean; /** Google's key for other languages. It lasts 7 days. */ key?: string; keyAt?: number }
const WEEK = 6.5 * 86_400_000
let own: Own | null = null, ready = false
const watching = new Set<() => void>()
const tell = () => watching.forEach(f => f())
export const loadOwn = () => loadItem('voice').then(raw => {
  try { const v = raw ? JSON.parse(raw) as Own : null; own = v && typeof v.sample === 'string' && typeof v.consent === 'string' ? v : null } catch { own = null }
  ready = true; tell()
}, () => { ready = true })
export const useOwn = () => useSyncExternalStore(f => { watching.add(f); if (!ready) void loadOwn(); return () => watching.delete(f) }, () => own, () => own)
const keep = async (v: Own) => { await saveItem('voice', JSON.stringify(v)); own = v; tell() }
export const useMine = (on: boolean) => own && keep({ ...own, on })
export const dropOwn = async () => { await dropItem('voice'); own = null; tell() }
/** The app was reset, so the copy in memory goes too. */
export const forgetOwn = () => { own = null; tell() }

const inSarvam = (lang: string) => canVoice(lang) || lang === 'en-IN' || lang === 'as-IN'
export const canMine = (lang: string) => !!own?.on && (inSarvam(lang) ? own.sarvam : !!own.key)
/** Throws when the service refuses, so the caller can fall back and say so. */
export async function sayMine(text: string, lang: string): Promise<string> {
  if (!own) throw new Error('No voice yet.')
  if (!inSarvam(lang) && own.key && Date.now() - (own.keyAt ?? 0) > WEEK) await keep({ ...own, key: await enrolVoice(own.sample, own.consent), keyAt: Date.now() })
  return (await myVoice(text, sarvamCode(lang), own.sample, own.key ?? '')).audio
}
/** Both services are asked. The voice counts as made only when one of them has really spoken with it. */
export async function makeOwn(sample: string, consent: string, seconds: number, line: string): Promise<{ audio: string; sarvam: boolean; google: boolean }> {
  const [spoken, key] = await Promise.all([
    myVoice(line, 'en-IN', sample).then(o => o.audio, (e: unknown) => e as Error),
    enrolVoice(sample, consent).catch((e: unknown) => e as Error),
  ])
  const sarvam = typeof spoken === 'string', google = typeof key === 'string'
  let audio = sarvam ? spoken : ''
  if (!sarvam && google) audio = (await myVoice(line, 'tl', sample, key)).audio
  if (!audio) throw spoken
  await keep({ sample, consent, seconds, at: Date.now(), on: true, sarvam, ...(google ? { key, keyAt: Date.now() } : {}) })
  return { audio, sarvam, google }
}
