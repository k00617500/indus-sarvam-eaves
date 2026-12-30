import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import { File, Paths } from 'expo-file-system'
import * as Speech from 'expo-speech'
import { pitchFor } from '../core/deviceVoice'
import { voiceFor } from './speak'

export type Sound = { uri: string } | { base64: string }
export interface Status { state: 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error'; time: number; duration: number }
export interface Engine {
  load: (s: Sound) => Promise<void>
  /** Reads text with a voice installed on this device. False when there is none for the language. */
  loadDevice: (text: string, lang: string, kind?: 'man' | 'woman') => Promise<boolean>
  play: () => Promise<void>; pause: () => void; seek: (seconds: number) => void; rate: (r: number) => void; loop: (on: boolean) => void; stop: () => void
}

export function makeEngine(tell: (s: Partial<Status>) => void): Engine {
  let player: AudioPlayer | null = null, speaking: { text: string; voice: { language: string; identifier: string }; pitch: number } | null = null, rate = 1, loop = false, ended = false, generation = 0, audioFile: File | null = null
  const quiet = () => { generation++; if (speaking) { speaking = null; void Speech.stop() } player?.remove(); player = null; try { audioFile?.delete() } catch { /* cache may already be gone */ } audioFile = null }
  const talk = () => {
    const mine = speaking
    if (!mine) return
    Speech.speak(mine.text, { language: mine.voice.language, voice: mine.voice.identifier, pitch: mine.pitch, rate, onStart: () => { if (speaking === mine) tell({ state: 'playing' }) }, onError: () => { if (speaking === mine) tell({ state: 'error' }) }, onDone: () => { if (speaking === mine) { if (loop) talk(); else tell({ state: 'ended' }) } } })
  }
  return {
    async load(sound) {
      quiet(); const mine = generation; ended = false
      let uri = 'uri' in sound ? sound.uri : ''
      if ('base64' in sound) {
        const file = new File(Paths.cache, `playing-${Date.now()}-${mine}` + (sound.base64.startsWith('UklGR') ? '.wav' : '.mp3'))
        file.create({ overwrite: true }); file.write(sound.base64, { encoding: 'base64' }); audioFile = file; uri = file.uri
      }
      await setAudioModeAsync({ playsInSilentMode: true })
      if (mine !== generation) return
      player = createAudioPlayer(uri, { updateInterval: 100 })
      player.loop = loop; player.setPlaybackRate(rate)
      player.addListener('playbackStatusUpdate', s => {
        if (mine !== generation) return
        ended = s.didJustFinish || (ended && !s.playing)
        tell({ time: s.currentTime, duration: s.duration || 0, state: s.isBuffering ? 'loading' : s.playing ? 'playing' : ended ? 'ended' : 'paused' })
      })
    },
    async loadDevice(text, lang, kind) { quiet(); const mine = generation; const voice = await voiceFor(lang, kind); if (!voice || mine !== generation) return false; speaking = { text, voice, pitch: pitchFor(voice.name, kind) }; return true },
    async play() { if (speaking) return talk(); if (ended) { ended = false; await player?.seekTo(0) } player?.play() },
    pause() { if (speaking) { void Speech.stop(); tell({ state: 'paused' }) } else player?.pause() },
    seek(t) { void player?.seekTo(t) },
    rate(r) { rate = r; player?.setPlaybackRate(r) },
    loop(on) { loop = on; if (player) player.loop = on },
    stop: quiet,
  }
}
