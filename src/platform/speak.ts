import * as Speech from 'expo-speech'
import { soundsLike } from '../core/deviceVoice'

/** A voice installed on this device for a language, if there is one. */
export async function voiceFor(lang: string, kind?: 'man' | 'woman') {
  const code = ({ tl: 'fil', 'od-IN': 'or', arz: 'ar' } as Record<string, string>)[lang] ?? lang.split('-')[0]!
  const all = (await Speech.getAvailableVoicesAsync()).filter(v => { const its = v.language.replace('_', '-'); return its.split('-')[0] === code || (lang === 'yue' && /^zh-(Hant-)?HK/i.test(its)) })
  return all.find(v => kind && soundsLike(v.name) === kind) ?? all[0]
}
