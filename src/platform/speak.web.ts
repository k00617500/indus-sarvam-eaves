/** Prefer local voices. Ask first before using a network voice. */
export async function speakOnDevice(text: string, lang: string): Promise<boolean> {
  if (!('speechSynthesis' in window)) return false
  let voices = speechSynthesis.getVoices()
  if (!voices.length) {
    await new Promise<void>(done => { speechSynthesis.onvoiceschanged = () => done(); setTimeout(done, 800) })
    voices = speechSynthesis.getVoices()
  }
  // Exact language subtag: "ko" must not catch Konkani ("kok"), nor the other way round.
  const code = ({ 'od-IN': 'or', tl: 'fil', arz: 'ar', yue: 'zh-HK' } as Record<string, string>)[lang] ?? lang.split('-')[0]!
  let voice = voices.find(v => v.localService && (v.lang.replace('_', '-') === code || v.lang.replace('_', '-').split('-')[0] === code))
  if (!voice) {
    const online = voices.find(v => !v.localService && (v.lang === code || v.lang.split('-')[0] === code))
    if (!online || !window.confirm('Use the browser’s online voice? The text will be sent to its speech provider.')) return false
    voice = online
  }
  speechSynthesis.cancel()
  const say = new SpeechSynthesisUtterance(text)
  say.voice = voice; say.lang = voice.lang; say.rate = 0.85
  speechSynthesis.speak(say)
  return true
}
