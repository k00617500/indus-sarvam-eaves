import { nameOf } from '../core/languages'
import { canVoice, sarvamCode } from '../core/support'
import { chosenVoice, voiceName, accentFor } from '../core/voices'
import { tts } from '../providers/sarvam'
import { canMine, ownMade, sayMine } from './myVoice'
import { kept, store } from './speechStore'
import { playTrack, type Loaded, type Track } from './tracks'

const cache = new Map<string, Loaded>()
const pending = new Map<string, Promise<Loaded>>()
const keep = (id: string, value: Loaded) => { cache.set(id, value); if (cache.size > 40) cache.delete(cache.keys().next().value!); return value }
/** Text read aloud: the person's own voice when it is on, then a standard voice, then the device itself. It always says which. */
export function speechOf(text: string, lang: string, standard = false, voice = chosenVoice(), targetHost=false, privateText=false): Track {
  const region=targetHost?'':accentFor(lang)
  const locale=lang==='en' && region!=='IN'?'en':sarvamCode(lang)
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
      const note = missed + (voice && locale!=='en' && (lang === 'en-IN' || canVoice(lang)) ? voiceName(voice) + ', AI voice by Sarvam' : 'Standard AI voice')
      const saved = !privateText && await kept(id), base64 = saved || await tts(text, locale, voice,region)
      if (!privateText && !saved) store(id, base64)
      return keep(id, { sound: { base64 }, note })
    }
    catch (e) {
      // Offline, or over the daily limit: the device can still read many languages.
      return { device: { text, lang }, why: e instanceof Error ? e.message : '', note: `${missed}Voice on this device` }
    }
    })()
    pending.set(id, job)
    try { return await job } finally { if (pending.get(id) === job) pending.delete(id) }
  } }
}
export const say = (text: string, lang: string) => playTrack({ ...speechOf(text, lang), note: nameOf(lang) ?? undefined })
export const useSay = () => ({ say, error: '' })
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
