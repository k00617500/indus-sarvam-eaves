import { BITS, animalWave } from '../core/animalAudio'
import type { Animal } from '../core/animals'

let media:HTMLAudioElement|undefined, url=''
function mobileCall(animal:Animal){
  media??=new Audio()
  media.pause()
  if(url)URL.revokeObjectURL(url)
  url=URL.createObjectURL(new Blob([animalWave(animal)],{type:'audio/wav'}))
  media.src=url
  void media.play().catch(()=>synth(animal))
}
export function callOf(animal:Animal){
  if(navigator.maxTouchPoints || matchMedia('(display-mode: standalone)').matches){
    try{return mobileCall(animal)}catch{/* Web Audio fallback */}
  }
  synth(animal)
}
let audio: AudioContext | undefined, playing: GainNode | undefined
/** Plays the chosen animal's call, made from tones on this device. It is an imitation, not a recording. */
function synth(animal: Animal) {
  try {
    const ctx = (audio ??= new AudioContext())
    if (ctx.state !== 'running') void ctx.resume().catch(()=>{audio=undefined})
    playing?.gain.setTargetAtTime(0, ctx.currentTime, .02)
    const out = playing = ctx.createGain(); out.gain.value = .2; out.connect(ctx.destination)
    for (const b of BITS[animal.call]) {
      const t = ctx.currentTime + .03 + b.at, tone = ctx.createOscillator(), level = ctx.createGain(), curve = b.hz.map(h => h * animal.pitch)
      tone.type = b.wave ?? 'sine'; tone.frequency.setValueAtTime(curve[0]!, t)
      curve.slice(1).forEach((h, i) => tone.frequency.linearRampToValueAtTime(h, t + b.long * (i + 1) / (curve.length - 1)))
      level.gain.setValueAtTime(.0001, t); level.gain.linearRampToValueAtTime(b.loud ?? 1, t + Math.min(.05, b.long * .25)); level.gain.setValueAtTime(b.loud ?? 1, t + b.long * .7); level.gain.exponentialRampToValueAtTime(.0001, t + b.long)
      const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = b.wave === 'sawtooth' || b.wave === 'square' ? Math.max(900, curve[0]! * 5) : 12_000
      tone.connect(soft).connect(level).connect(out)
      const wobble = (hz: number, far: number, target: AudioParam) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.value = far; o.connect(g).connect(target); o.start(t); o.stop(t + b.long + .05) }
      if (b.shake) wobble(b.shake[0], b.shake[1], tone.frequency)
      if (b.rough) wobble(b.rough, .45 * (b.loud ?? 1), level.gain)
      if (b.noise) {
        const n = Math.ceil(ctx.sampleRate * b.long), buffer = ctx.createBuffer(1, n, ctx.sampleRate), data = buffer.getChannelData(0)
        for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1
        const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain()
        source.buffer = buffer; band.type = 'bandpass'; band.frequency.value = curve[0]! * 2.5; band.Q.value = .8; g.gain.value = b.noise * 2
        source.connect(band).connect(g).connect(level); source.start(t)
      }
      tone.start(t); tone.stop(t + b.long + .05)
    }
  } catch { /* A call is a nicety, never a reason to fail. */ }
}
