import { useEffect, useId, useSyncExternalStore } from 'react'
import { makeEngine, type Sound, type Status } from '../platform/player'

export const RATES = [.5, .75, 1, 1.25, 1.5, 2]
/** Something that can be played. `load` runs once, the first time it is needed. */
export interface Track { id: string; title: string; note?: string; /** Loudness of each slice, for drawing the wave. */ peaks?: number[]; seconds?: number; load: () => Promise<Loaded> }
export interface Loaded { sound?: Sound; /** Read by the device itself when there is no sound file. */ device?: { text: string; lang: string; /** A man's or a woman's voice, when the speaker has a name. */ kind?: 'man' | 'woman' }; note?: string; /** Why the online voice did not work. */ why?: string }
interface Now extends Status { track: Track | null; error: string; note: string; rate: number; loop: boolean; /** The device voice has no timeline. */ timed: boolean }

let now: Now = { track: null, state: 'idle', time: 0, duration: 0, error: '', note: '', rate: 1, loop: false, timed: true }
const watching = new Set<() => void>(), shown = new Map<string, number>()
const put = (s: Partial<Now>) => { now = { ...now, ...s }; watching.forEach(f => f()) }
let engine: ReturnType<typeof makeEngine> | undefined
const get = () => (engine ??= makeEngine(s => { if (now.track && !(now.state === 'loading' && s.state === 'paused')) put(s.state === 'error' ? { state: 'error', error: 'This sound could not be played. Tap play to try again.' } : s) }))
let turn = 0

export async function playTrack(track: Track) {
  const mine = ++turn, e = get()
  if (now.track) e.pause()
  put({ track, state: 'loading', time: 0, duration: track.seconds ?? 0, error: '', note: track.note ?? '', timed: true })
  try {
    const got = await track.load()
    if (mine !== turn) return
    if (got.sound) await e.load(got.sound)
    // The device often has no such voice. What went wrong online is the reason that helps, so that is what is shown.
    else if (!got.device || !(await e.loadDevice(got.device.text, got.device.lang, got.device.kind))) throw new Error(got.why || 'This device has no voice for this language. Connect to the internet to hear it.')
    if (mine !== turn) return
    put({ note: got.note ?? track.note ?? '', timed: !!got.sound })
    e.rate(now.rate); e.loop(now.loop)
    await e.play()
  } catch (err) {
    if (mine !== turn) return
    // The browser holds sound back until a tap when loading took long. The person can press play.
    if ((err as DOMException).name === 'NotAllowedError') return put({ state: 'paused' })
    put({ state: 'error', error: err instanceof Error ? err.message : 'This sound could not be played.' })
  }
}
export const player = {
  toggle(track?: Track) {
    if (track && now.track?.id !== track.id) return void playTrack(track)
    if (!now.track) return
    if (now.state === 'error' || now.state === 'idle') return void playTrack(now.track)
    if (now.state === 'playing') return get().pause()
    if (now.state !== 'loading') void get().play().catch(() => put({ state: 'error', error: 'This sound could not be played. Tap play to try again.' }))
  },
  replay() { if (!now.track) return; if (now.state === 'error' || !now.timed) return void playTrack(now.track); get().seek(0); void get().play().catch(() => {}) },
  seek: (t: number) => get().seek(t),
  rate(r: number) { put({ rate: r }); get().rate(r) },
  loop() { put({ loop: !now.loop }); get().loop(now.loop) },
  stop(id?: string) { if (!now.track || (id && now.track.id !== id)) return; turn++; get().stop(); put({ track: null, state: 'idle', time: 0, duration: 0, error: '', note: '' }) },
}
export const usePlayer = () => useSyncExternalStore(f => { watching.add(f); return () => watching.delete(f) }, () => now, () => now)
/** A player drawn on the page registers here, so the bar at the bottom does not show the same sound twice. */
export function useShown(id: string) {
  const key = useId()
  useEffect(() => { if (!id) return; shown.set(id, (shown.get(id) ?? 0) + 1); watching.forEach(f => f()); return () => { const n = (shown.get(id) ?? 1) - 1; if (n) shown.set(id, n); else shown.delete(id); watching.forEach(f => f()) } }, [id, key])
}
export const isShown = (id: string) => shown.has(id)
