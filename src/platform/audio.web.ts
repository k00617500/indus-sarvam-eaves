import { useEffect, useRef, useState } from 'react'
import { voicePitch } from '../core/pitch'
import { denoise, toWav } from '../core/denoise'

const LIMIT_MS = 28_000

async function clean(clip: Blob): Promise<Blob> {
  try {
    const audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await clip.arrayBuffer())
    return new Blob([toWav(denoise(audio.getChannelData(0)), audio.sampleRate)], { type: 'audio/wav' })
  } catch {
    return clip
  }
}

export function useRecorder(onClip: (clip: Blob) => void, onError: (m: string) => void) {
  const [recording, setRecording] = useState(false)
  const [pitch,setPitch] = useState(0)
  const [level, setLevel] = useState(0)
  const active = useRef<{ stop: () => void } | null>(null)
  const starting = useRef(false)
  const gone = useRef(false)
  const drop = useRef(false)
  const done = useRef(onClip)
  done.current = onClip

  const stop = () => active.current?.stop()
  /** Stop and throw the audio away. */
  const cancel = () => { drop.current = true; active.current?.stop() }
  useEffect(() => {
    gone.current = false
    return () => { gone.current = true; active.current?.stop() }
  }, [])

  async function start() {
    if (starting.current || active.current) return
    starting.current = true
    drop.current = false
    let release = () => {}
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      release = () => stream.getTracks().forEach(t => t.stop())
      // Leaving the page while the permission prompt was open must not start a hidden recording.
      if (gone.current || drop.current || document.hidden) return release()
      const meter = new AudioContext()
      const stopStream = release
      release = () => { stopStream(); void meter.close() }
      const analyser = meter.createAnalyser()
      analyser.fftSize = 4096
      meter.createMediaStreamSource(stream).connect(analyser)
      const data = new Float32Array(analyser.fftSize)
      const tick = setInterval(() => {
        analyser.getFloatTimeDomainData(data)
        setPitch(voicePitch(data,meter.sampleRate))
        setLevel(Math.min(1, Math.sqrt(data.reduce((a, v) => a + v * v, 0) / data.length) * 6))
      }, 80)
      const stopMeter = release
      release = () => { clearInterval(tick); setPitch(0); stopMeter() }
      const parts: Blob[] = []
      const recorder = new MediaRecorder(stream)
      recorder.ondataavailable = e => parts.push(e.data)
      const limit = setTimeout(() => recorder.state === 'recording' && recorder.stop(), LIMIT_MS)
      recorder.onstop = () => {
        clearTimeout(limit); release()
        active.current = null
        if (gone.current) return
        if (drop.current) { setRecording(false); setLevel(0); return }
        setRecording(false); setLevel(0)
        const clip = new Blob(parts, { type: recorder.mimeType })
        if (clip.size > 1000) void clean(clip).then(c => { if (!gone.current && !drop.current) done.current(c) })
        else onError('That was too short to hear.')
      }
      recorder.start()
      active.current = { stop: () => recorder.state === 'recording' && recorder.stop() }
      setRecording(true)
    } catch {
      release() // never leave the microphone open after a failed start
      onError('The microphone is blocked. Allow it in your browser.')
    } finally {
      starting.current = false
    }
  }
  return { recording, pitch, level, start, stop, cancel }
}

export async function playBase64(base64: string) {
  await new Audio(`data:audio/wav;base64,${base64}`).play()
}
