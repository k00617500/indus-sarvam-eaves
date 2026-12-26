import { useEffect, useRef, useState } from 'react'
import { isolate, LIMIT_SECONDS, peaksOf, RATE, silent, wavOf, type Clip } from '../core/clip'
import { voicePitch } from '../core/pitch'

export const base64Of = (blob: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = () => no(r.error); r.readAsDataURL(blob) })

/** `asIs` keeps the voice as it was said, for copying it: its loudness, tone and room are part of it. */
async function toClip(raw: Blob, limit: number, asIs = false): Promise<Clip> {
  const ctx = new OfflineAudioContext(1, 1, RATE)
  // Decoding here also brings every microphone to one sample rate.
  const heard = (await ctx.decodeAudioData(await raw.arrayBuffer())).getChannelData(0).slice(0, RATE * limit)
  if (silent(heard)) throw new Error('No sound came through. Check that the right microphone is on.')
  const { samples, cleaned } = asIs ? { samples: heard, cleaned: undefined } : isolate(heard, RATE)
  const file = new Blob([wavOf(samples)], { type: 'audio/wav' })
  return { cleaned, file, uri: URL.createObjectURL(file), seconds: samples.length / RATE, peaks: peaksOf(samples), base64: () => base64Of(file) }
}

export function useRecorder(onClip: (clip: Clip) => void, onError: (m: string) => void, limit = LIMIT_SECONDS, asIs = false) {
  const [state, setState] = useState<'idle' | 'on' | 'paused' | 'cleaning'>('idle')
  const [pitch, setPitch] = useState(0)
  const [levels, setLevels] = useState<number[]>([])
  const [seconds, setSeconds] = useState(0)
  const active = useRef<{ stop: () => void; pause: () => void; resume: () => void } | null>(null)
  const starting = useRef(false)
  /** Changes on every start and cancel, so an old clip or a late permission can never slip through. */
  const session = useRef(0)
  const done = useRef(onClip)
  done.current = onClip

  const stop = () => active.current?.stop()
  const cancel = () => { session.current++; stop(); setState('idle') }
  useEffect(() => () => { session.current++; active.current?.stop() }, [])

  async function start() {
    if (active.current || starting.current) return
    starting.current = true
    const id = ++session.current
    let release = () => {}
    try {
      // The browser's filters would level the loudness and change the tone, so a voice sample is recorded without them.
      const wants = { echoCancellation: !asIs, noiseSuppression: !asIs, autoGainControl: !asIs, voiceIsolation: !asIs } as MediaTrackConstraints
      const stream = await navigator.mediaDevices.getUserMedia({ audio: wants })
      release = () => stream.getTracks().forEach(t => t.stop())
      if (id !== session.current) return release()
      const meter = new AudioContext()
      const analyser = meter.createAnalyser()
      analyser.fftSize = 4096
      meter.createMediaStreamSource(stream).connect(analyser)
      const recorder = new MediaRecorder(stream), parts: Blob[] = [], data = new Float32Array(analyser.fftSize)
      let spent = 0, since = performance.now()
      const time = () => (spent + (recorder.state === 'recording' ? performance.now() - since : 0)) / 1000
      const tick = setInterval(() => {
        if (recorder.state !== 'recording') return
        analyser.getFloatTimeDomainData(data)
        const near = data.subarray(-1024)
        setPitch(voicePitch(data, meter.sampleRate))
        setLevels(l => [...l.slice(-119), Math.min(1, Math.sqrt(near.reduce((a, v) => a + v * v, 0) / near.length) * 6)])
        setSeconds(time())
        if (time() >= limit) finish()
      }, 70)
      release = () => { clearInterval(tick); stream.getTracks().forEach(t => t.stop()); void meter.close(); setPitch(0) }
      recorder.ondataavailable = e => parts.push(e.data)
      const finish = () => {
        active.current = null
        if (recorder.state === 'recording') spent += performance.now() - since
        if (recorder.state !== 'inactive') recorder.stop()
        release()
        if (id === session.current) setState('cleaning')
      }
      recorder.onstop = () => {
        if (id !== session.current) return
        if (spent < 500) { setState('idle'); return onError('That was too short to hear.') }
        void toClip(new Blob(parts, { type: recorder.mimeType }), limit, asIs).then(clip => {
          if (id === session.current) { setState('idle'); done.current(clip) } else URL.revokeObjectURL(clip.uri)
        }, e => { if (id === session.current) { setState('idle'); onError(/No sound/.test(String(e)) ? (e as Error).message : 'That recording could not be opened. Try again.') } })
      }
      // The microphone can be unplugged or taken by a call.
      stream.getAudioTracks()[0]!.onended = () => { if (active.current) finish() }
      active.current = {
        stop: finish,
        pause: () => { if (recorder.state === 'recording') { recorder.pause(); spent += performance.now() - since; setPitch(0); setState('paused') } },
        resume: () => { if (recorder.state === 'paused') { recorder.resume(); since = performance.now(); setState('on') } },
      }
      recorder.start(); since = performance.now()
      setLevels([]); setSeconds(0); setState('on')
    } catch (e) {
      release(); active.current = null; setState('idle')
      const why = (e as DOMException).name
      onError(why === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in your browser’s site settings.' : why === 'NotFoundError' ? 'No microphone was found.' : 'The microphone could not start. Another app may be using it.')
    } finally { starting.current = false }
  }
  return { recording: state === 'on' || state === 'paused', paused: state === 'paused', cleaning: state === 'cleaning', pitch, levels, seconds, limit, start, stop, cancel, pause: () => active.current?.pause(), resume: () => active.current?.resume() }
}
export const forget = (uri: string) => { if (uri.startsWith('blob:')) URL.revokeObjectURL(uri) }
