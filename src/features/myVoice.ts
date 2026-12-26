import { useSyncExternalStore } from 'react'
import { matchLevel } from '../core/loudness'
import { sarvamCode } from '../core/support'
import { dropItem, loadItem, saveItem } from '../platform/storage'
import { enrolVoice, myVoice } from '../providers/sarvam'

/** The person's own voice. The recording stays on this device and is sent only to make speech. */
export interface Own { sample: string; seconds: number; at: number; /** Used when something is read aloud. */ on: boolean; /** Our proof that the spoken permission was heard. It lasts 7 days. */ pass: string; keyAt: number }
const WEEK = 6.5 * 86_400_000
let own: Own | null = null, ready = false
const watching = new Set<() => void>()
const tell = () => watching.forEach(f => f())
export const loadOwn = () => loadItem('voice').then(raw => {
  try { const v = raw ? JSON.parse(raw) as Own : null; own = v && typeof v.sample === 'string' && typeof v.pass === 'string' && !('consent' in v) ? v : null } catch { own = null }
  // A recording from an older version cannot be used any more, so it does not stay behind.
  if (raw && !own) void dropItem('voice')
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

/** The languages Sarvam can speak in a copied voice. */
const COPIES = new Set(['en', 'en-IN', 'as-IN', 'bn-IN', 'gu-IN', 'hi-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN'])
/** When the voice was made, so speech from an older one is never reused. */
export const ownMade = () => own?.at ?? 0
export const canMine = (lang: string) => !!own?.on && COPIES.has(lang)
/** Throws when the service refuses, so the caller can fall back and say so. */
export async function sayMine(text: string, lang: string): Promise<string> {
  if (!own) throw new Error('No voice yet.')
  let v = own
  const mine = round
  // The permission is checked again each week.
  if (Date.now() - v.keyAt > WEEK) { const { pass } = await enrolVoice(v.sample); v = { ...own ?? v, pass, keyAt: Date.now() }; await keep(v, mine) }
  return matchLevel((await myVoice(text, sarvamCode(lang), v.sample, v.pass)).audio, v.sample)
}
/** The recording must say the permission sentence. The voice counts as made only once Sarvam has really spoken with it. */
export async function makeOwn(sample: string, seconds: number, line: string): Promise<string> {
  const mine = ++round
  const { pass } = await enrolVoice(sample), keyAt = Date.now()
  if (mine !== round) throw new Error('Your voice was deleted.')
  const audio = matchLevel((await myVoice(line, 'en-IN', sample, pass)).audio, sample)
  await keep({ sample, seconds, at: keyAt, on: true, pass, keyAt }, mine)
  return audio
}
