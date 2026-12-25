import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { play } from '../platform/sound'
import { useRecorder } from '../platform/audio'

/** A recorder with a visible timer that throws the audio away if you switch away. */
export function useRecording(onClip: (clip: Blob) => void, onError: (m: string) => void) {
  const rec = useRecorder(onClip, onError)
  const starting = useRef(false)
  /** Changes whenever the person leaves or cancels, so a start still waiting for the tone is dropped. */
  const token = useRef(0)
  useEffect(() => () => { token.current++ }, [])
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!rec.recording) return setSeconds(0)
    const tick = setInterval(() => setSeconds(s => s + 1), 1000)
    const sub = AppState.addEventListener('change', state => { if (state === 'background') rec.cancel() })
    return () => { clearInterval(tick); sub.remove() }
  }, [rec.recording])
  return { ...rec, seconds, start: async () => {
    if (starting.current || rec.recording) return
    starting.current = true
    // Let the tone finish first, so it is not in the clip.
    const mine = token.current
    try {
      play('start'); await new Promise(r => setTimeout(r, 160))
      if (mine === token.current && AppState.currentState !== 'background') await rec.start()
    } finally { starting.current = false }
  }, stop: () => { token.current++; rec.stop(); play('stop') }, cancel: () => { token.current++; rec.cancel() } }
}
