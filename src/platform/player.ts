import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import { File, Paths } from 'expo-file-system'
import * as Speech from 'expo-speech'
import { voiceFor } from './speak'

export type Sound = { uri: string } | { base64: string }
export interface Status { state: 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error'; time: number; duration: number }
export interface Engine {
  load: (s: Sound) => Promise<void>
  /** Reads text with a voice installed on this device. False when there is none for the language. */
  loadDevice: (text: string, lang: string) => Promise<boolean>
  play: () => Promise<void>; pause: () => void; seek: (seconds: number) => void; rate: (r: number) => void; loop: (on: boolean) => void; stop: () => void
}

export function makeEngine(tell: (s: Partial<Status>) => void): Engine {
  let player: AudioPlayer | null = null, speaking: { text: string; voice: { language: string; identifier: string } } | null = null, rate = 1, loop = false, ended = false
  const quiet = () => { if (speaking) { speaking = null; void Speech.stop() } player?.remove(); player = null }
  const talk = () => {
    const mine = speaking
    if (!mine) return
    Speech.speak(mine.text, { language: mine.voice.language, voice: mine.voice.identifier, rate, onStart: () => tell({ state: 'playing' }), onError: () => tell({ state: 'error' }), onDone: () => { if (speaking === mine) { if (loop) talk(); else tell({ state: 'ended' }) } } })
  }
  return {
    async load(sound) {
      quiet(); ended = false
      let uri = 'uri' in sound ? sound.uri : ''
      if ('base64' in sound) {
        const file = new File(Paths.cache, sound.base64.startsWith('UklGR') ? 'playing.wav' : 'playing.mp3')
        file.create({ overwrite: true }); file.write(sound.base64, { encoding: 'base64' }); uri = file.uri
      }
      await setAudioModeAsync({ playsInSilentMode: true })
      player = createAudioPlayer(uri, { updateInterval: 100 })
      player.loop = loop; player.setPlaybackRate(rate)
      player.addListener('playbackStatusUpdate', s => {
        ended = s.didJustFinish || (ended && !s.playing)
        tell({ time: s.currentTime, duration: s.duration || 0, state: s.isBuffering ? 'loading' : s.playing ? 'playing' : ended ? 'ended' : 'paused' })
      })
    },
    async loadDevice(text, lang) { quiet(); const voice = await voiceFor(lang); if (!voice) return false; speaking = { text, voice }; return true },
    async play() { if (speaking) return talk(); if (ended) { ended = false; await player?.seekTo(0) } player?.play() },
    pause() { if (speaking) { void Speech.stop(); tell({ state: 'paused' }) } else player?.pause() },
    seek(t) { void player?.seekTo(t) },
    rate(r) { rate = r; player?.setPlaybackRate(r) },
    loop(on) { loop = on; if (player) player.loop = on },
    stop: quiet,
  }
}
