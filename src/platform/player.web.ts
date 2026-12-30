import { voiceFor as anyVoice } from './speak'
import { pitchFor } from '../core/deviceVoice'
import type { Engine, Status } from './player'

const voiceFor = anyVoice as unknown as (lang: string, kind?: 'man' | 'woman') => Promise<SpeechSynthesisVoice | undefined>

/** One player for the whole app, so two sounds never overlap. */
export function makeEngine(tell: (s: Partial<Status>) => void): Engine {
  const audio = new Audio()
  audio.preload = 'auto'
  let blob = '', speaking: { text: string; voice: SpeechSynthesisVoice; pitch: number } | null = null, rate = 1, loop = false, frame = 0, turn = 0
  const length = () => (Number.isFinite(audio.duration) ? audio.duration : 0)
  const follow = () => { cancelAnimationFrame(frame); const step = () => { tell({ time: audio.currentTime, duration: length() }); if (!audio.paused) frame = requestAnimationFrame(step) }; step() }
  audio.onloadedmetadata = () => tell({ duration: length() })
  audio.onplaying = () => { tell({ state: 'playing' }); follow() }
  audio.onpause = () => { if (!audio.ended) tell({ state: 'paused' }) }
  audio.onwaiting = () => tell({ state: 'loading' })
  audio.onended = () => tell({ state: 'ended', time: length() })
  audio.onerror = () => { if (audio.getAttribute('src')) tell({ state: 'error' }) }
  const talk = () => {
    if (!speaking) return
    speechSynthesis.cancel()
    const say = new SpeechSynthesisUtterance(speaking.text), mine = speaking
    say.voice = mine.voice; say.lang = mine.voice.lang; say.rate = rate; say.pitch = mine.pitch
    say.onstart = () => tell({ state: 'playing' })
    say.onend = () => { if (speaking === mine) { if (loop) talk(); else tell({ state: 'ended' }) } }
    say.onerror = e => { if (speaking === mine && !['interrupted', 'canceled'].includes(e.error)) tell({ state: 'error' }) }
    speechSynthesis.speak(say)
  }
  const quiet = () => { turn++; if (speaking) { speaking = null; speechSynthesis.cancel(); speechSynthesis.resume() /* A paused browser voice would stay silent for the next words. */ } audio.pause(); audio.removeAttribute('src'); if (blob) URL.revokeObjectURL(blob); blob = '' }
  return {
    async load(sound) {
      quiet()
      let src = 'uri' in sound ? sound.uri : ''
      if ('base64' in sound) {
        const bytes = Uint8Array.from(atob(sound.base64), c => c.charCodeAt(0))
        src = blob = URL.createObjectURL(new Blob([bytes], { type: sound.base64.startsWith('UklGR') ? 'audio/wav' : 'audio/mpeg' }))
      }
      audio.src = src; audio.playbackRate = rate; audio.loop = loop
    },
    async loadDevice(text, lang, kind) {
      quiet()
      const mine = turn, voice = await voiceFor(lang, kind)
      if (!voice || mine !== turn) return false
      speaking = { text, voice, pitch: pitchFor(voice.name, kind) }
      return true
    },
    async play() { if (!speaking) return void await audio.play(); if (speechSynthesis.paused) { speechSynthesis.resume(); tell({ state: 'playing' }) } else talk() },
    pause() { if (speaking) { speechSynthesis.pause(); tell({ state: 'paused' }) } else audio.pause() },
    seek(t) { if (!speaking) { audio.currentTime = t; tell({ time: t }) } },
    rate(r) { rate = r; audio.playbackRate = r; audio.defaultPlaybackRate = r; if (speaking && speechSynthesis.speaking && !speechSynthesis.paused) talk() },
    loop(on) { loop = on; audio.loop = on },
    stop: quiet,
  }
}
