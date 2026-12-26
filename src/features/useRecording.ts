import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { play } from '../platform/sound'
import type { Clip } from '../core/clip'
import { useRecorder } from '../platform/audio'
import { player } from './tracks'

/** A recorder that stops by itself if you switch away, so it never listens unseen. What was said so far is kept. */
export function useRecording(onClip: (clip: Clip) => void, onError: (m: string) => void, limit?: number, asIs?: boolean) {
  const rec = useRecorder(onClip, onError, limit, asIs)
  const stop = useRef(rec.stop)
  stop.current = rec.stop
  const starting = useRef(false)
  /** Changes whenever the person leaves or cancels, so a start still waiting for the tone is dropped. */
  const token = useRef(0)
  useEffect(() => () => { token.current++ }, [])
  useEffect(() => {
    if (!rec.recording) return
    const sub = AppState.addEventListener('change', state => { if (state === 'background') stop.current() })
    return () => sub.remove()
  }, [rec.recording])
  return { ...rec, start: async () => {
    if (starting.current || rec.recording) return
    starting.current = true
    player.stop()
    // Let the tone finish first, so it is not in the clip.
    const mine = token.current
    try {
      play('start'); await new Promise(r => setTimeout(r, 160))
      if (mine === token.current && AppState.currentState !== 'background') await rec.start()
    } finally { starting.current = false }
  }, stop: () => { token.current++; rec.stop(); play('stop') }, cancel: () => { token.current++; rec.cancel() } }
}
