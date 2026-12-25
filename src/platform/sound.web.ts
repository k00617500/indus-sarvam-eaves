import type { Cue } from './sound'
export type { Cue } from './sound'

// Each cue is a few soft notes: [frequency, start, length] in hertz and seconds.
const NOTES: Record<Cue, [number, number, number][]> = {
  right: [[660, 0, .12], [990, .09, .2]], wrong: [[240, 0, .16], [196, .1, .2]],
  start: [[520, 0, .08]], stop: [[390, 0, .1]], flip: [[820, 0, .04]],
  done: [[523, 0, .14], [659, .11, .14], [784, .22, .14], [1047, .33, .3]],
}
let on = true
let audio: AudioContext | null = null
export const setSound = (value: boolean) => { on = value }

export function play(cue: Cue) {
  if (!on || typeof AudioContext === 'undefined') return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    for (const [hz, at, length] of NOTES[cue]) {
      const t = audio.currentTime + at, tone = audio.createOscillator(), gain = audio.createGain()
      tone.type = 'sine'; tone.frequency.value = hz
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(cue === 'flip' ? .03 : .09, t + .012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
      tone.connect(gain).connect(audio.destination)
      tone.start(t); tone.stop(t + length + .02)
    }
  } catch { /* Sound is a nicety, never a reason to fail. */ }
}
