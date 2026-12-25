/**
 * Spectral gating. Cuts the sound into short overlapping frames, learns the steady
 * background (fans, traffic hum) from the quietest frames, and turns it down in
 * every frame. It cannot remove other people talking.
 */
const N = 512, HOP = N / 2

function fft(re: Float64Array, im: Float64Array, inverse: boolean) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { [re[i], re[j]] = [re[j]!, re[i]!]; [im[i], im[j]] = [im[j]!, im[i]!] }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / len
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(angle * k), s = Math.sin(angle * k), a = i + k, b = a + len / 2
      const r = re[b]! * c - im[b]! * s, m = re[b]! * s + im[b]! * c
      re[b] = re[a]! - r; im[b] = im[a]! - m
      re[a] = re[a]! + r; im[a] = im[a]! + m
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] = re[i]! / n; im[i] = im[i]! / n }
}

export function denoise(input: Float32Array, floor = 0.15): Float32Array {
  if (input.length < N * 4) return input.slice()
  // Square-root Hann on the way in and out adds back to exactly 1 at half overlap.
  const win = Float64Array.from({ length: N }, (_, i) => Math.sin((Math.PI * i) / N))
  const frames: { re: Float64Array; im: Float64Array; power: number }[] = []
  for (let start = -HOP; start < input.length; start += HOP) {
    const re = new Float64Array(N), im = new Float64Array(N)
    for (let i = 0; i < N; i++) re[i] = (input[start + i] ?? 0) * win[i]!
    fft(re, im, false)
    frames.push({ re, im, power: re.reduce((a, v, i) => a + v * v + im[i]! * im[i]!, 0) })
  }
  const inner = frames.slice(1, -2)
  const quiet = [...inner].sort((a, b) => a.power - b.power).slice(0, Math.max(1, Math.floor(inner.length * 0.1)))
  const noise = Float64Array.from({ length: N }, (_, k) =>
    quiet.reduce((a, f) => a + Math.hypot(f.re[k]!, f.im[k]!), 0) / quiet.length)

  const out = new Float32Array(input.length)
  frames.forEach((f, n) => {
    for (let k = 0; k < N; k++) {
      const mag = Math.hypot(f.re[k]!, f.im[k]!)
      const gain = mag > 0 ? Math.max(floor, (mag - 1.5 * noise[k]!) / mag) : 0
      f.re[k] = f.re[k]! * gain; f.im[k] = f.im[k]! * gain
    }
    fft(f.re, f.im, true)
    const start = -HOP + n * HOP
    for (let i = 0; i < N; i++) {
      const at = start + i
      if (at >= 0 && at < out.length) out[at] = out[at]! + f.re[i]! * win[i]!
    }
  })
  return out
}

export function toWav(samples: Float32Array, rate: number): ArrayBuffer {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  text(36, 'data'); view.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
  return view.buffer
}

