import { denoise, toWav } from './denoise'

export const RATE = 16_000
/** The longest recording. It keeps the upload under the hosting limit; the timer always shows the real length. */
export const LIMIT_SECONDS = 120

/** What cleaning did to a recording, measured on the sound itself. */
export interface Cleaned { /** Seconds that hold a voice. */ voice: number; /** How much further the voice stands above the background than before, in decibels. */ clearer: number }
export interface Clip { cleaned?: Cleaned; /** What is uploaded. */ file: Blob; /** What the player opens. */ uri: string; seconds: number; peaks: number[]; /** The WAV as base64, for saving on the device. */ base64: () => Promise<string> }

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
const loud = (s: Float32Array, from: number, to: number) => { let sum = 0; for (let i = from; i < to; i++) sum += s[i]! ** 2; return Math.sqrt(sum / Math.max(1, to - from)) }
/**
 * Cleans a recording, then finds the parts where someone speaks and turns the gaps between them down.
 * A little is kept before and after each part, so soft first and last sounds are not cut.
 */
export function isolate(input: Float32Array, rate: number): { samples: Float32Array; cleaned: Cleaned } {
  const samples = cleanSpeech(input, rate), step = Math.round(rate * .02), n = Math.floor(samples.length / step)
  if (n < 10) return { samples, cleaned: { voice: samples.length / rate, clearer: 0 } }
  const level = Array.from({ length: n }, (_, i) => loud(samples, i * step, (i + 1) * step)), order = [...level].sort((a, b) => a - b)
  const floor = order[Math.floor(n * .1)]!, top = order[Math.floor(n * .95)]!, bar = Math.min(top * .5, Math.max(floor * 2.5, top * .08))
  const speech = level.map(v => v > bar), near = speech.map((_, i) => { for (let k = Math.max(0, i - 16); k <= Math.min(n - 1, i + 8); k++) if (speech[k]) return true; return false })
  const above = (s: Float32Array) => {
    const mean = (want: boolean) => { let sum = 0, count = 0; for (let i = 0; i < n; i++) if ((want ? speech[i] : !near[i])) { sum += loud(s, i * step, (i + 1) * step) ** 2; count++ } return count ? Math.sqrt(sum / count) : null }
    const v = mean(true), b = mean(false)
    return v && b ? 20 * Math.log10(v / b) : null
  }
  const before = above(input)
  let gain = 1
  for (let i = 0; i < n * step; i++) { const want = near[Math.floor(i / step)] ? 1 : .2; gain += (want - gain) * (want > gain ? .02 : .002); samples[i] = samples[i]! * gain }
  const after = above(samples)
  return { samples, cleaned: { voice: near.filter(Boolean).length * step / rate, clearer: before === null || after === null ? 0 : Math.max(0, Math.round(after - before)) } }
}
/** Is there anything to hear? */
export const silent = (samples: Float32Array) => { let top = 0; for (const v of samples) top = Math.max(top, Math.abs(v)); return top < .006 }
export const wavOf = (samples: Float32Array, rate = RATE) => toWav(samples, rate)
export const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`
