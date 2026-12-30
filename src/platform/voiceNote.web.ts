export interface Note { data: string; seconds: number }
export const canRecord = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices
/** Records until `stop` or the limit. `done` gets the note, or null when it was thrown away or too short. `full` means the limit ended it, so nobody has asked to send it yet. */
export async function recordNote(limit: number, done: (note: Note | null, why?: string, full?: boolean) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(e => { throw new Error((e as DOMException).name === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in your browser’s site settings.' : 'The microphone could not start.') })
  // A low rate is plenty for speech and keeps each message small.
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }), parts: Blob[] = [], since = performance.now()
  let keep = false, full = false
  const stop = (send: boolean) => { if (recorder.state === 'inactive') return; keep = send; clearTimeout(end); recorder.stop() }
  const end = setTimeout(() => { full = true; stop(true) }, limit * 1000)
  recorder.ondataavailable = e => parts.push(e.data)
  recorder.onstop = () => {
    stream.getTracks().forEach(t => t.stop())
    const seconds = Math.min(limit, (performance.now() - since) / 1000)
    if (!keep) return done(null)
    if (seconds < .8) return done(null, 'That was too short to send.')
    const reader = new FileReader()
    // Browsers write the codec in different ways, and players do not need it, so only the plain type is kept.
    const type = (recorder.mimeType || 'audio/webm').split(';')[0]!.trim()
    reader.onload = () => { const all = String(reader.result); done({ data: `data:${type};base64,${all.slice(all.indexOf(';base64,') + 8)}`, seconds: Math.round(seconds) || 1 }, undefined, full) }
    reader.onerror = () => done(null, 'That recording could not be read.')
    reader.readAsDataURL(new Blob(parts, { type: recorder.mimeType || 'audio/webm' }))
  }
  recorder.start()
  return { stop }
}
