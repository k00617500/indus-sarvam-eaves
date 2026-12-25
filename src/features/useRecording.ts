import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { play } from '../platform/sound'
import { useRecorder } from '../platform/audio'

/** A recorder with a visible timer that throws the audio away if you switch away. */
export function useRecording(onClip: (clip: Blob) => void, onError: (m: string) => void) {
  const rec = useRecorder(onClip, onError)
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!rec.recording) return setSeconds(0)
    const tick = setInterval(() => setSeconds(s => s + 1), 1000)
    const sub = AppState.addEventListener('change', state => { if (state === 'background') rec.cancel() })
    return () => { clearInterval(tick); sub.remove() }
  }, [rec.recording])
  return { ...rec, seconds, start: () => { play('start'); return rec.start() }, stop: () => { rec.stop(); play('stop') } }
}
