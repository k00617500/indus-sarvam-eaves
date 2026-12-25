/** Cuts a 16-bit PCM WAV into parts of at most `seconds`, in the quietest place near each limit. Undefined if it is not such a file. */
export function cutWav(bytes: Uint8Array, seconds: number): Uint8Array[] | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tag = (at: number) => String.fromCharCode(...bytes.slice(at, at + 4))
  if (bytes.length < 46 || tag(0) !== 'RIFF' || tag(36) !== 'data' || view.getUint16(22, true) !== 1 || view.getUint16(34, true) !== 16) return
  const rate = view.getUint32(24, true), total = Math.floor((bytes.length - 44) / 2)
  if (rate < 8000 || rate > 48_000 || total / rate > 125) return
  if (total <= rate * seconds) return [bytes]
  const parts: Uint8Array[] = [], step = Math.floor(rate / 20)
  const loud = (at: number) => { let sum = 0; for (let i = at; i < Math.min(total, at + step); i++) sum += Math.abs(view.getInt16(44 + i * 2, true)); return sum }
  for (let from = 0; from < total;) {
    let to = Math.min(total, from + rate * seconds)
    if (to < total) {
      let best = Infinity, at = to
      for (let i = to - rate * 5; i + step <= to; i += step) { const l = loud(i); if (l <= best) { best = l; at = i + Math.floor(step / 2) } }
      to = at
    }
    const part = new Uint8Array(44 + (to - from) * 2)
    part.set(bytes.subarray(0, 44)); part.set(bytes.subarray(44 + from * 2, 44 + to * 2), 44)
    const head = new DataView(part.buffer)
    head.setUint32(4, part.length - 8, true); head.setUint32(40, part.length - 44, true)
    parts.push(part); from = to
  }
  return parts
}
