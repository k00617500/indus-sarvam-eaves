import { createAudioPlayer, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio'
import { File, Paths } from 'expo-file-system'
import { useEffect, useRef, useState } from 'react'
import { denoise, toWav } from '../core/denoise'

const RATE = 16000, LIMIT_MS = 28_000

function dropFile(name: string) {
  try { const f = new File(Paths.cache, name); if (f.exists) f.delete() } catch { /* the cache is cleared by the system anyway */ }
}

/** Phone recorder: raw PCM from the mic, cleaned by the same code as the web, sent as WAV. */
export function useRecorder(onClip: (clip: Blob) => void, onError: (m: string) => void) {
  const [recording, setRecording] = useState(false)
  const [level, setLevel] = useState(0)
  const chunks = useRef<Float32Array[]>([])
  const rate = useRef(RATE)
  const channels = useRef(1)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const done = useRef(onClip)
  done.current = onClip
  const { stream } = useAudioStream({
    sampleRate: RATE, channels: 1, encoding: 'float32',
    onBuffer: b => {
      const data = new Float32Array(b.data.slice(0))
      rate.current = b.sampleRate
      channels.current = b.channels
      chunks.current.push(data)
      setLevel(Math.min(1, Math.sqrt(data.reduce((a, v) => a + v * v, 0) / Math.max(1, data.length)) * 6))
    },
  })

  function cancel() {
    chunks.current = []
    stop()
  }

  function stop() {
    clearTimeout(timer.current)
    if (!chunks.current.length && !recording) return
    stream.stop()
    setRecording(false); setLevel(0)
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true })
    const all = chunks.current
    chunks.current = []
    const step = channels.current
    const mono = new Float32Array(all.reduce((a, c) => a + Math.floor(c.length / step), 0))
    let at = 0
    for (const c of all) for (let i = 0; i + step <= c.length; i += step) mono[at++] = c[i]!
    if (!all.length) return
    if (mono.length < rate.current / 2) return onError('That was too short to hear.')
    const file = new File(Paths.cache, 'clip.wav')
    file.create({ overwrite: true })
    file.write(new Uint8Array(toWav(denoise(mono), rate.current)))
    done.current(file as unknown as Blob)
  }
  const stopRef = useRef(stop)
  stopRef.current = stop

  async function start() {
    try {
      if (!(await requestRecordingPermissionsAsync()).granted) return onError('Allow the microphone to use this.')
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      chunks.current = []
      await stream.start()
      setRecording(true)
      timer.current = setTimeout(() => stopRef.current(), LIMIT_MS)
    } catch {
      onError('The microphone could not start.')
    }
  }
  const cancelRef = useRef(cancel)
  cancelRef.current = cancel
  useEffect(() => () => { cancelRef.current(); dropFile('clip.wav') }, [])
  return { recording, pitch:0, level, start, stop, cancel }
}

export async function playBase64(base64: string) {
  const file = new File(Paths.cache, 'say.wav')
  file.create({ overwrite: true })
  file.write(base64, { encoding: 'base64' })
  const player = createAudioPlayer(file.uri)
  player.addListener('playbackStatusUpdate', s => { if (s.didJustFinish) { player.remove(); dropFile('say.wav') } })
  player.play()
}
