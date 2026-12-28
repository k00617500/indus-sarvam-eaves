/** Prefer voices on the device. An online browser voice is used when there is no other; the privacy page says so. */
export async function voiceFor(lang: string): Promise<SpeechSynthesisVoice | undefined> {
  if (!('speechSynthesis' in window)) return
  let voices = speechSynthesis.getVoices()
  if (!voices.length) {
    await new Promise<void>(done => { speechSynthesis.onvoiceschanged = () => done(); setTimeout(done, 800) })
    voices = speechSynthesis.getVoices()
  }
  // Exact language subtag: "ko" must not catch Konkani ("kok"), nor the other way round.
  const code = ({ 'od-IN': 'or', tl: 'fil', arz: 'ar', yue: 'zh-HK' } as Record<string, string>)[lang] ?? lang.split('-')[0]!
  const is = (v: SpeechSynthesisVoice) => { const has = v.lang.replace('_', '-'); if (code === 'fil' && has.split('-')[0] === 'tl') return true; return has === code || has.split('-')[0] === code }
  return voices.find(v => v.localService && is(v)) ?? voices.find(is)
}
