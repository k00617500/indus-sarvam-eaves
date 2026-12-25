import { useState } from 'react'
import { playBase64 } from '../platform/audio'
import { speakOnDevice } from '../platform/speak'
import { canVoice, sarvamCode } from '../core/support'
import { tts } from '../providers/sarvam'
import { useApp } from '../state'

/** Sarvam's voice when you have added a key, otherwise a voice already on the device. */
export function useSay() {
  const { hasKey } = useApp()
  const [error, setError] = useState('')
  const cache = useState(() => new Map<string, string>())[0]
  async function say(text: string, lang: string) {
    setError('')
    try {
      if (hasKey && canVoice(lang)) {
        const id = `${lang}|${text}`
        const audio = cache.get(id) ?? (await tts(text, sarvamCode(lang)))
        cache.set(id, audio)
        await playBase64(audio)
      } else if (!(await speakOnDevice(text, lang))) setError('This device has no voice for that language. Show the text instead, or check that a Sarvam voice covers it.')
    } catch (e) {
      if (!(await speakOnDevice(text, lang).catch(() => false))) setError(errorText(e))
    }
  }
  return { say, error }
}
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
