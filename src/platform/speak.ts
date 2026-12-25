import * as Speech from 'expo-speech'

/** A voice installed on this device for a language, if there is one. */
export async function voiceFor(lang: string) {
  const code = ({ tl: 'fil', 'od-IN': 'or', arz: 'ar' } as Record<string, string>)[lang] ?? lang.split('-')[0]!
  return (await Speech.getAvailableVoicesAsync()).find(v => v.language.replace('_', '-').split('-')[0] === code)
}
