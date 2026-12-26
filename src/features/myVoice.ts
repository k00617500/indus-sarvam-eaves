import { useSyncExternalStore } from 'react'
import { canVoice, sarvamCode } from '../core/support'
import { dropItem, loadItem, saveItem } from '../platform/storage'
import { enrolVoice, myVoice } from '../providers/sarvam'

/** The person's own voice. The recordings stay on this device and are sent only to make speech. */
export interface Own { sample: string; consent: string; seconds: number; at: number; /** Used when something is read aloud. */ on: boolean; /** Sarvam made speech with it: English and Indian languages. */ sarvam: boolean; /** Google's key, and our proof that it accepted the spoken consent. Both last 7 days. */ key: string; pass: string; keyAt: number }
const WEEK = 6.5 * 86_400_000
let own: Own | null = null, ready = false
const watching = new Set<() => void>()
const tell = () => watching.forEach(f => f())
export const loadOwn = () => loadItem('voice').then(raw => {
  try { const v = raw ? JSON.parse(raw) as Own : null; own = v && typeof v.sample === 'string' && typeof v.consent === 'string' ? { ...v, key: v.key ?? '', pass: v.pass ?? '', keyAt: v.pass ? v.keyAt : 0 } : null } catch { own = null }
  ready = true; tell()
}, () => { ready = true })
export const useOwn = () => useSyncExternalStore(f => { watching.add(f); if (!ready) void loadOwn(); return () => watching.delete(f) }, () => own, () => own)
/** Goes up when the voice is deleted, so work that was still running cannot bring it back. */
let round = 0
const keep = async (v: Own, mine = round) => {
  if (mine !== round) throw new Error('Your voice was deleted.')
  await saveItem('voice', JSON.stringify(v))
  if (mine !== round) { await dropItem('voice'); throw new Error('Your voice was deleted.') }
  own = v; tell()
}
export const useMine = (on: boolean) => own && keep({ ...own, on })
export const dropOwn = async () => { round++; own = null; tell(); await dropItem('voice') }
/** The app was reset, so the copy in memory goes too. */
export const forgetOwn = () => { round++; own = null; tell() }

const inSarvam = (lang: string) => canVoice(lang) || lang === 'en-IN' || lang === 'as-IN'
/** When the voice was made, so speech from an older one is never reused. */
export const ownMade = () => own?.at ?? 0
export const canMine = (lang: string) => !!own?.on && (own.sarvam || !inSarvam(lang))
/** Throws when the service refuses, so the caller can fall back and say so. */
export async function sayMine(text: string, lang: string): Promise<string> {
  if (!own) throw new Error('No voice yet.')
  let v = own
  const mine = round
  // The consent is checked again each week, and once for a voice made before passes existed.
  if (Date.now() - v.keyAt > WEEK) { const { voice, pass } = await enrolVoice(v.sample, v.consent); v = { ...own ?? v, key: voice, pass, keyAt: Date.now() }; await keep(v, mine) }
  return (await myVoice(text, sarvamCode(lang), v.sample, v.pass, v.key)).audio
}
/** Google first checks that the consent was spoken by the same person. If it refuses, nothing is made or kept. The voice counts as made only once a service has really spoken with it. */
export async function makeOwn(sample: string, consent: string, seconds: number, line: string): Promise<{ audio: string; sarvam: boolean }> {
  const mine = ++round
  const { voice: key, pass } = await enrolVoice(sample, consent), keyAt = Date.now()
  if (mine !== round) throw new Error('Your voice was deleted.')
  const spoken = await myVoice(line, 'en-IN', sample, pass, key).then(o => o.audio, () => ''), audio = spoken || (await myVoice(line, 'tl', sample, pass, key)).audio
  await keep({ sample, consent, seconds, at: keyAt, on: true, sarvam: !!spoken, key, pass, keyAt }, mine)
  return { audio, sarvam: !!spoken }
}
