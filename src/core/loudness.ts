/** Makes speech from a copied voice as loud as the person spoke in their own recording. Both are 16-bit WAV in base64. */
const bytesOf = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0))
function samplesOf(wav: Uint8Array) {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength), tag = (at: number) => String.fromCharCode(...wav.subarray(at, at + 4))
  if (wav.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null
  let bits = 0
  for (let at = 12; at + 8 <= wav.length; at += 8 + view.getUint32(at + 4, true) + (view.getUint32(at + 4, true) & 1)) {
    if (tag(at) === 'fmt ') bits = view.getUint16(at + 22, true)
    if (tag(at) === 'data') return bits === 16 ? { view, from: at + 8, count: Math.floor(Math.min(view.getUint32(at + 4, true), wav.length - at - 8) / 2) } : null
  }
  return null
}
/** Average loudness where someone is speaking, and the highest point, both from 0 to 1. */
export function levelOf(wav: Uint8Array) {
  const s = samplesOf(wav)
  if (!s) return null
  const at = (i: number) => s.view.getInt16(s.from + i * 2, true) / 32768
  let sum = 0, n = 0, peak = 0
  for (let i = 0; i < s.count; i++) peak = Math.max(peak, Math.abs(at(i)))
  // Pauses are left out. What counts as one follows the recording, so a soft voice is measured like a loud one.
  for (let i = 0; i < s.count; i++) { const v = at(i); if (Math.abs(v) > peak * .08) { sum += v * v; n++ } }
  return n ? { rms: Math.sqrt(sum / n), peak } : null
}
export function matchLevel(spoken: string, sample: string): string {
  try {
    const out = bytesOf(spoken), have = levelOf(out), want = levelOf(bytesOf(sample)), s = samplesOf(out)
    if (!have || !want || !s) return spoken
    // Never louder than full scale, and never a jump so large that noise takes over.
    const gain = Math.max(.25, Math.min(6, .97 / have.peak, want.rms / have.rms))
    if (Math.abs(gain - 1) < .05) return spoken
    for (let i = 0; i < s.count; i++) s.view.setInt16(s.from + i * 2, Math.max(-32768, Math.min(32767, Math.round(s.view.getInt16(s.from + i * 2, true) * gain))), true)
    let text = ''
    for (let i = 0; i < out.length; i += 32768) text += String.fromCharCode(...out.subarray(i, i + 32768))
    return btoa(text)
  } catch { return spoken }
}
