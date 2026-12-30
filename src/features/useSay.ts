import { nameOf } from '../core/languages'
import { canVoice, sarvamCode } from '../core/support'
import { chosenVoice, kindOf, voiceName, accentFor } from '../core/voices'
import { PACKS } from '../content/phrases'
import { isLang } from '../core/places'
import { clip, tts, type Built } from '../providers/sarvam'
import { canMine, ownMade, sayMine } from './myVoice'
import { kept, store } from './speechStore'
import { playTrack, type Loaded, type Track } from './tracks'

const cache = new Map<string, Loaded>()
const pending = new Map<string, Promise<Loaded>>()
const keep = (id: string, value: Loaded) => { cache.set(id, value); if (cache.size > 40) cache.delete(cache.keys().next().value!); return value }
/** Phrases that ship with the app, by their words, so their sound can be shared. */
const phrases = new Map<string, Map<string, string>>()
function phraseId(text: string, lang: string) {
  if (!isLang(lang)) return
  let ids = phrases.get(lang)
  if (!ids) phrases.set(lang, ids = new Map(Object.entries(PACKS[lang] ?? {}).map(([id, said]) => [said.native, id])))
  return ids.get(text)
}
/** Text read aloud: the person's own voice when it is on, then a standard voice, then the device itself. It always says which. */
export function speechOf(text: string, lang: string, standard = false, voice = chosenVoice(), targetHost=false, privateText=false, line?: Built): Track {
  const region=targetHost?'':accentFor(lang)
  const locale=lang==='en' && region!=='IN'?'en':sarvamCode(lang)
  const phrase = privateText || line ? undefined : phraseId(text, lang), built = line ?? (phrase && { k: 'p' as const, i: phrase })
  // Invalidate older cached audio that may contain spoken TTS instructions.
  const mine = !standard && canMine(lang), id = `say-v2|${mine ? 'mine' + ownMade() : 'std' + voice}|${region}|${locale}|${privateText ? 'private|' : ''}${text}`
  return { id, title: text, load: async () => {
    const old = cache.get(id)
    if (old) return old
    const running = pending.get(id)
    if (running) return running
    const job = (async (): Promise<Loaded> => {
    let missed = ''
    if (mine) try { return keep(id, { sound: { base64: await sayMine(text, lang) }, note: 'Your voice, made by AI' }) } catch { missed = 'Your voice did not work this time. ' }
    try {
      const named = !!voice && locale!=='en' && (lang === 'en-IN' || canVoice(lang))
      let by = 'sarvam'
      const said = (who: string) => { by = who }
      const began = Date.now(), saved = !privateText && await kept(id), online = () => tts(text, locale, voice,region,said)
      const base64 = saved || await (built ? clip(built, locale, voice, said).catch(e => {
        // Only a missing clip or a line that did not get through is asked for the other way. A voice that failed would only fail again, slowly.
        if (![0, 400, 404, 405, 500].includes((e as { status?: number }).status ?? 0) || Date.now() - began > 15_000) throw e
        return online()
      }) : online())
      // A stand-in is neither kept nor given the name of the chosen voice.
      const standIn = by !== 'sarvam' && (lang === 'en-IN' || canVoice(lang))
      if (!privateText && !saved && !standIn) store(id, base64)
      const note = missed + (standIn ? 'Stand-in AI voice' : named ? voiceName(voice) + ', AI voice by Sarvam' : 'Standard AI voice')
      return standIn ? { sound: { base64 }, note } : keep(id, { sound: { base64 }, note })
    }
    catch (e) {
      // Offline, or over the daily limit: the device can still read many languages.
      return { device: { text, lang, kind: kindOf(voice) }, why: e instanceof Error ? e.message : '', note: `${missed}Voice on this device` }
    }
    })()
    pending.set(id, job)
    try { return await job } finally { if (pending.get(id) === job) pending.delete(id) }
  } }
}
export const say = (text: string, lang: string) => playTrack({ ...speechOf(text, lang), note: nameOf(lang) ?? undefined })
export const useSay = () => ({ say, error: '' })
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
