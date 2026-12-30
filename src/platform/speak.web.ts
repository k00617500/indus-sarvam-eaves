import { soundsLike } from '../core/deviceVoice'

/** Prefer voices on the device. An online browser voice is used when there is no other; the privacy page says so. */
export async function voiceFor(lang: string, kind?: 'man' | 'woman'): Promise<SpeechSynthesisVoice | undefined> {
  if (!('speechSynthesis' in window)) return
  let voices = speechSynthesis.getVoices()
  if (!voices.length) {
    await new Promise<void>(done => { speechSynthesis.onvoiceschanged = () => done(); setTimeout(done, 800) })
    voices = speechSynthesis.getVoices()
  }
  // Exact language subtag: "ko" must not catch Konkani ("kok"), nor the other way round.
  const code = ({ 'od-IN': 'or', tl: 'fil', arz: 'ar', yue: 'zh-HK' } as Record<string, string>)[lang] ?? lang.split('-')[0]!
  const is = (v: SpeechSynthesisVoice) => { const has = v.lang.replace('_', '-'); if (code === 'fil' && has.split('-')[0] === 'tl') return true; return has === code || has.split('-')[0] === code }
  const all = voices.filter(is).sort((a, b) => Number(b.localService) - Number(a.localService))
  return all.find(v => kind && soundsLike(v.name) === kind) ?? all[0]
}
