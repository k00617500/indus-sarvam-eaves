import * as Speech from 'expo-speech'

/** Speak with a voice installed on this device. False when it has none for the language. */
export async function speakOnDevice(text: string, lang: string): Promise<boolean> {
  const voice = (await Speech.getAvailableVoicesAsync()).find(v => v.language.replace('_', '-').startsWith(lang.slice(0, 2)))
  if (!voice) return false
  Speech.speak(text, { language: voice.language, voice: voice.identifier, rate: 0.85 })
  return true
}
