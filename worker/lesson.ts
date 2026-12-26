import { PACKS, PHRASES, SCENE_IDS, type Scene, type Said } from '../src/content/phrases'
import { isLang, LANGUAGES } from '../src/core/places'

// Never forward arbitrary client text or provider settings to either model.
export function topicFor(to: string, input: string) {
  if (!isLang(to) || !SCENE_IDS.includes(input as Scene)) return
  const phrases = PHRASES.filter(p => p.scene === input && !PACKS[to]?.[p.id])
  if (phrases.length) return { to, phrases }
}
type Topic = NonNullable<ReturnType<typeof topicFor>>
const scripts: Record<string, RegExp> = {
  'od-IN': /\p{Script=Oriya}/u, 'pa-IN': /\p{Script=Gurmukhi}/u,
  'gu-IN': /\p{Script=Gujarati}/u, 'ml-IN': /\p{Script=Malayalam}/u,
}
function clean(s: unknown) {
  if (typeof s !== 'string' || !s.trim() || s.length > 400 || /[<>\x00-\x1f]/.test(s)) throw Error('invalid phrase')
  return s.trim()
}
export function readLesson(topic: Topic, text: string) {
  const data = JSON.parse(text.replace(/^\s*\x60{3}(?:json)?|\x60{3}\s*$/gi, ''))
  const lines: Record<string, Said> = {}
  for (const { id } of topic.phrases) {
    const native = clean(data?.[id]?.native), roman = clean(data?.[id]?.roman)
    if ((scripts[topic.to] && !scripts[topic.to]!.test(native)) || !/\p{Script=Latin}/u.test(roman)) throw Error('invalid script')
    lines[id] = { native, roman }
  }
  return lines
}

export async function generateLesson(topic: Topic, gemini: string | undefined, sarvam: string | undefined,
  reserve: () => Promise<'ok'|'day'|'minute'>) {
  const phrases = Object.fromEntries(topic.phrases.map(p => [p.id, p.en]))
  const prompt = 'Translate each phrase into polite everyday ' + LANGUAGES[topic.to] + ' (' + topic.to +
    '). Use its local writing system (Odia for od-IN, Gurmukhi for pa-IN). Preserve meaning and urgency. ' +
    'Return only a JSON object keyed by the exact input IDs. Each value must be {"native":"translated phrase","roman":"pronunciation in Latin letters"}. ' +
    'Repeat the translation in roman when already Latin. Spell out numbers. Input ' + JSON.stringify(phrases)
  async function send(url: string, auth: Record<string, string>, body: object) {
    const r = await fetch(url, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(24000),
      headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(body) })
    if (!r.ok) throw Error('model ' + r.status)
    return r.json()
  }
  if (gemini) {
    try {
      const r = await send('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',
        { 'x-goog-api-key': gemini }, { contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'minimal' }, maxOutputTokens: 4096 } })
      const text = r.candidates[0].content.parts.filter((p: {thought?: boolean}) => !p.thought).map((p: {text:string}) => p.text).join('')
      return { by: 'gemini', lines: readLesson(topic, text) }
    } catch (e) {
      if (!sarvam) throw e
      const quota = await reserve()
      if (quota !== 'ok') return quota
    }
  }
  if (!sarvam) throw Error('configuration')
  const r = await send('https://api.sarvam.ai/v2/chat/completions', { 'api-subscription-key': sarvam },
    { model: 'sarvam-105b', messages: [{ role: 'user', content: prompt }], max_tokens: 3500, temperature: 0 })
  return { by: 'sarvam', lines: readLesson(topic, r.choices[0].message.content) }
}
