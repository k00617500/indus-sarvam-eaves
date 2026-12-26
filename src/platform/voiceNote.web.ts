export interface Note { data: string; seconds: number }
export const canRecord = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices
/** Records until `stop` or the limit. `done` gets the note to send, or null when it was thrown away or too short. */
export async function recordNote(limit: number, done: (note: Note | null, why?: string) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(e => { throw new Error((e as DOMException).name === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in your browser’s site settings.' : 'The microphone could not start.') })
  // A low rate is plenty for speech and keeps each message small.
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }), parts: Blob[] = [], since = performance.now()
  let keep = false
  const stop = (send: boolean) => { if (recorder.state === 'inactive') return; keep = send; clearTimeout(end); recorder.stop() }
  const end = setTimeout(() => stop(true), limit * 1000)
  recorder.ondataavailable = e => parts.push(e.data)
  recorder.onstop = () => {
    stream.getTracks().forEach(t => t.stop())
    const seconds = Math.min(limit, (performance.now() - since) / 1000)
    if (!keep) return done(null)
    if (seconds < .8) return done(null, 'That was too short to send.')
    const reader = new FileReader()
    reader.onload = () => done({ data: String(reader.result).replace(/;codecs=([\w.]+)[^;]*;/, ';codecs=$1;'), seconds: Math.round(seconds) || 1 })
    reader.onerror = () => done(null, 'That recording could not be read.')
    reader.readAsDataURL(new Blob(parts, { type: recorder.mimeType || 'audio/webm' }))
  }
  recorder.start()
  return { stop }
}
