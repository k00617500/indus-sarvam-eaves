import { useState } from 'react'
import { playBase64 } from '../platform/audio'
import { speakOnDevice } from '../platform/speak'
import { canVoice, sarvamCode } from '../core/support'
import { tts } from '../providers/sarvam'

export function useSay() {
  const [error, setError] = useState('')
  const cache = useState(() => new Map<string, string>())[0]
  async function say(text: string, lang: string) {
    setError('')
    try {
      if (canVoice(lang)) {
        const id = `${lang}|${text}`
        const audio = cache.get(id) ?? (await tts(text, sarvamCode(lang)))
        cache.set(id, audio)
        await playBase64(audio)
      } else if (!(await speakOnDevice(text, lang))) setError('No matching voice is installed. Enable this language in your device’s speech settings.')
    } catch (e) {
      if (!(await speakOnDevice(text, lang).catch(() => false))) setError(errorText(e))
    }
  }
  return { say, error }
}
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
