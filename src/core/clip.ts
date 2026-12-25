import { denoise, toWav } from './denoise'

export const RATE = 16_000
/** The longest recording. It keeps the upload under the hosting limit; the timer always shows the real length. */
export const LIMIT_SECONDS = 120

export interface Clip { /** What is uploaded. */ file: Blob; /** What the player opens. */ uri: string; seconds: number; peaks: number[]; /** The WAV as base64, for saving on the device. */ base64: () => Promise<string> }

/** Loudness of each slice, scaled so the loudest is 1. */
export function peaksOf(samples: Float32Array, count = 56): number[] {
  const size = Math.max(1, Math.floor(samples.length / count))
  const out = Array.from({ length: count }, (_, i) => { let sum = 0; for (let k = i * size; k < Math.min(samples.length, (i + 1) * size); k++) sum += samples[k]! ** 2; return Math.sqrt(sum / size) })
  const top = Math.max(...out, 1e-4)
  return out.map(v => v / top)
}

/**
 * Cleans speech before it is sent or played: removes rumble below 80 Hz, turns down steady background sound
 * and raises quiet voices to a normal level. It cannot separate two people talking or take out loud music.
 */
export function cleanSpeech(input: Float32Array, rate: number): Float32Array {
  const a = Math.exp(-2 * Math.PI * 80 / rate), high = new Float32Array(input.length)
  let x = 0, y = 0
  for (let i = 0; i < input.length; i++) { y = a * (y + input[i]! - x); x = input[i]!; high[i] = y }
  const out = denoise(high)
  let sum = 0, peak = 0, n = 0
  for (const v of out) { peak = Math.max(peak, Math.abs(v)); if (Math.abs(v) > .004) { sum += v * v; n++ } }
  if (!n) return out
  const gain = Math.min(.1 / Math.sqrt(sum / n), .89 / peak, 12)
  return out.map(v => v * gain)
}
/** Is there anything to hear? */
export const silent = (samples: Float32Array) => { let top = 0; for (const v of samples) top = Math.max(top, Math.abs(v)); return top < .006 }
export const wavOf = (samples: Float32Array, rate = RATE) => toWav(samples, rate)
export const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`
