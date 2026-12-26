import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio'
import { File, Paths } from 'expo-file-system'
import { useEffect, useRef, useState } from 'react'
import { isolate, LIMIT_SECONDS, peaksOf, RATE, silent, wavOf, type Clip } from '../core/clip'
import { voicePitch } from '../core/pitch'

export const forget = (uri: string) => { try { const f = new File(uri); if (f.exists) f.delete() } catch { /* the cache is cleared by the system anyway */ } }

/** Phone recorder: raw sound from the microphone, cleaned by the same code as the web. */
export function useRecorder(onClip: (clip: Clip) => void, onError: (m: string) => void, limit = LIMIT_SECONDS, _asIs = false) {
  const [state, setState] = useState<'idle' | 'on' | 'paused'>('idle')
  const [levels, setLevels] = useState<number[]>([])
  const [seconds, setSeconds] = useState(0)
  const [pitch, setPitch] = useState(0)
  const chunks = useRef<Float32Array[]>([]), size = useRef(0), rate = useRef(RATE), paused = useRef(false), live = useRef(false)
  const done = useRef(onClip)
  done.current = onClip
  const { stream } = useAudioStream({
    sampleRate: RATE, channels: 1, encoding: 'float32',
    onBuffer: b => {
      if (paused.current || !live.current) return
      const all = new Float32Array(b.data.slice(0)), step = b.channels
      const data = step === 1 ? all : all.filter((_, i) => i % step === 0)
      rate.current = b.sampleRate
      chunks.current.push(data); size.current += data.length
      setPitch(voicePitch(data, b.sampleRate))
      setLevels(l => [...l.slice(-119), Math.min(1, Math.sqrt(data.reduce((a, v) => a + v * v, 0) / Math.max(1, data.length)) * 6)])
      setSeconds(size.current / b.sampleRate)
      if (size.current / b.sampleRate >= limit) stopRef.current()
    },
  })
  function stop() {
    if (!live.current) return
    live.current = false
    stream.stop(); setState('idle'); setPitch(0)
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true })
    const all = new Float32Array(size.current)
    let at = 0
    for (const c of chunks.current) { all.set(c, at); at += c.length }
    chunks.current = []; size.current = 0
    if (!all.length) return
    if (all.length < rate.current / 2) return onError('That was too short to hear.')
    if (silent(all)) return onError('No sound came through. Check the microphone.')
    const { samples, cleaned } = isolate(all, rate.current)
    const file = new File(Paths.cache, `clip-${Date.now()}.wav`)
    file.create({ overwrite: true })
    file.write(new Uint8Array(wavOf(samples, rate.current)))
    done.current({ cleaned, file: file as unknown as Blob, uri: file.uri, seconds: samples.length / rate.current, peaks: peaksOf(samples), base64: () => file.base64() })
  }
  const stopRef = useRef(stop)
  stopRef.current = stop
  const cancel = () => { chunks.current = []; size.current = 0; stopRef.current() }
  async function start() {
    try {
      if (!(await requestRecordingPermissionsAsync()).granted) return onError('Allow the microphone in your phone’s settings to use this.')
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      chunks.current = []; size.current = 0; paused.current = false; live.current = true
      setLevels([]); setSeconds(0)
      await stream.start()
      setState('on')
    } catch { live.current = false; onError('The microphone could not start.') }
  }
  useEffect(() => () => cancel(), [])
  return { recording: state !== 'idle', paused: state === 'paused', cleaning: false, pitch, levels, seconds, limit, start, stop, cancel,
    pause: () => { paused.current = true; setPitch(0); setState('paused') }, resume: () => { paused.current = false; setState('on') } }
}
