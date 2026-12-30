import { PACKS, PHRASES, SCENE_IDS, type Scene, type Said } from '../src/content/phrases'
import { adopt } from '../src/core/adopt'
import { LANGUAGES } from '../src/core/places'
import { canTranslate } from '../src/core/support'
import { askGemini } from './backup'

// Never forward arbitrary client text or provider settings to either model.
export function topicFor(to: string, input: string) {
  if (typeof to !== 'string' || !adopt(to) || !SCENE_IDS.includes(input as Scene)) return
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
  const viaGemini = async () => {
    const out = await askGemini([{ text: prompt + '. Add one more key "sure", a number from 0 to 1: how well you really know this language. Use a low number if you would have to guess words.' }])
    return { by: 'gemini', sure: typeof out.sure === 'number' ? out.sure : .4, lines: readLesson(topic, JSON.stringify(out)) }
  }
  const viaSarvam = async () => {
    const r = await fetch('https://api.sarvam.ai/v2/chat/completions', { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(24000), headers: { 'api-subscription-key': sarvam!, 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'sarvam-105b', messages: [{ role: 'user', content: prompt }], max_tokens: 3500, temperature: 0, reasoning_effort: 'none' }) })
    if (!r.ok) throw Error('model ' + r.status)
    return { by: 'sarvam', sure: canTranslate(topic.to) ? 1 : .4, lines: readLesson(topic, ((await r.json()) as { choices: { message: { content: string } }[] }).choices[0]!.message.content) }
  }
  // Sarvam knows Indian languages best, so it goes first there. For the rest of the world Gemini does.
  const ways = [...(sarvam ? [viaSarvam] : []), ...(gemini ? [viaGemini] : [])]
  if (!canTranslate(topic.to)) ways.reverse()
  if (!ways.length) throw Error('configuration')
  try { return await ways[0]!() } catch (e) {
    if (!ways[1]) throw e
    const quota = await reserve()
    return quota === 'ok' ? await ways[1]() : quota
  }
}
