/**
 * Soft background music for the landing page, made note by note in the browser. There is no recording, so nothing is downloaded or licensed.
 * Plucked notes wander over a pentatonic scale, which is shared by folk music on every continent, above slow chords.
 */
export const hasMusic = typeof AudioContext !== 'undefined'
const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26, 739.99], CHORDS = [[146.83, 220, 293.66], [123.47, 185, 293.66], [196, 246.94, 293.66], [220, 277.18, 329.63]]
const BEAT = .42, AHEAD = .6
let audio: AudioContext | null = null, out: GainNode | null = null, timer: ReturnType<typeof setInterval> | undefined, beat = 0, next = 0, step = 3

function note(hz: number, at: number, length: number, loud: number, slow: boolean) {
  const tone = audio!.createOscillator(), gain = audio!.createGain()
  tone.type = slow ? 'sine' : 'triangle'; tone.frequency.value = hz
  gain.gain.setValueAtTime(.0001, at)
  gain.gain.exponentialRampToValueAtTime(loud, at + (slow ? length * .4 : .012))
  gain.gain.exponentialRampToValueAtTime(.0001, at + length)
  tone.connect(gain).connect(out!)
  tone.start(at); tone.stop(at + length + .05)
}
function fill() {
  // After a sleep the clock is far ahead, so the missed beats are skipped and not played all at once.
  if (next < audio!.currentTime) next = audio!.currentTime + .05
  for (; next < audio!.currentTime + AHEAD; next += BEAT, beat++) {
    if (beat % 16 === 0) for (const hz of CHORDS[(beat / 16) % CHORDS.length]!) note(hz, next, BEAT * 17, .045, true)
    if (beat % 2 === 0 ? Math.random() < .8 : Math.random() < .3) {
      step = Math.max(0, Math.min(SCALE.length - 1, step + Math.floor(Math.random() * 5) - 2))
      note(SCALE[step]!, next, 1.6, beat % 8 === 0 ? .13 : .085, false)
    }
  }
}
/** Starts after a tap, because browsers allow sound only then. Returns whether it plays. */
export function startMusic(): boolean {
  if (!hasMusic) return false
  if (timer) return true
  try {
    audio ??= new AudioContext()
    void audio.resume()
    out = audio.createGain()
    out.gain.setValueAtTime(.0001, audio.currentTime)
    out.gain.exponentialRampToValueAtTime(.8, audio.currentTime + 1.5)
    out.connect(audio.destination)
    next = audio.currentTime + .1; beat = 0
    fill()
    timer = setInterval(fill, 200)
    return true
  } catch { stopMusic(); return false }
}
/** Fades out, so it never ends with a click. */
export function stopMusic() {
  clearInterval(timer); timer = undefined
  const old = out; out = null
  if (!audio || !old) return
  old.gain.cancelScheduledValues(audio.currentTime)
  old.gain.setTargetAtTime(0, audio.currentTime, .12)
  setTimeout(() => old.disconnect(), 900)
}
