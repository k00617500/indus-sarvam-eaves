/** Only voices that run on this device (localService), so no text leaves it. */
export async function speakOnDevice(text: string, lang: string): Promise<boolean> {
  if (!('speechSynthesis' in window)) return false
  let voices = speechSynthesis.getVoices()
  if (!voices.length) {
    await new Promise<void>(done => { speechSynthesis.onvoiceschanged = () => done(); setTimeout(done, 800) })
    voices = speechSynthesis.getVoices()
  }
  const code = lang === 'od-IN' ? 'or' : lang.slice(0, 2)
  const voice = voices.find(v => v.localService && v.lang.replace('_', '-').startsWith(code))
  if (!voice) return false
  speechSynthesis.cancel()
  const say = new SpeechSynthesisUtterance(text)
  say.voice = voice; say.lang = voice.lang; say.rate = 0.85
  speechSynthesis.speak(say)
  return true
}
