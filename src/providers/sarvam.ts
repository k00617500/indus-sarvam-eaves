import { isDemo } from '../platform/demo'
import { canTranslate } from '../core/support'
/** Community always uses the hosted API. XAMPP builds may opt into a loopback AI gateway. */
const LIVE = process.env.EXPO_PUBLIC_API_ORIGIN || 'https://eaves-main.vercel.app'
export const API = (typeof location !== 'undefined' && /\.vercel\.app$/.test(location.hostname) ? '' : LIVE) + '/api'

export class SarvamError extends Error {
  constructor(message: string, public status: number) { super(message) }
}
const friendly: Record<number, string> = {
  401: 'Online services are unavailable. Try a built-in phrase.',
  402: 'Online credits are exhausted. Built-in phrases still work.',
  403: 'Online services are unavailable. Try a built-in phrase.',
  502: 'No reliable result came back. Try a clearer photo or shorter input.',
  429: 'Too many requests. Wait a minute and try again.',
  503: 'The speech or translation service is temporarily unavailable. Try again shortly.',
}

async function post<T>(path: string, body: object | FormData): Promise<T> {
  if (isDemo) throw new SarvamError('Sending is switched off in this preview. Open Eaves to use it.', 0)
  const form = body instanceof FormData
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 60_000)
  let res: Response
  try {
    const gateway = typeof location !== 'undefined' && location.origin==='http://localhost' && process.env.EXPO_PUBLIC_LOCAL_GATEWAY==='1'
      ? 'http://127.0.0.1:48163/api' : API
    res = await fetch(gateway + path, {
      method: 'POST',
      headers: { 'x-eaves': '1', ...(form ? {} : { 'content-type': 'application/json' }) },
      body: form ? body : JSON.stringify(body),
      signal: abort.signal,
    })
  } catch {
    throw new SarvamError('Could not reach Sarvam. Check your connection.', 0)
  } finally {
    clearTimeout(timer)
  }
  if (!res.ok) {
    const reason = await res.json().then((j: { reason?: string }) => j.reason, () => undefined)
    if (reason === 'configuration') throw new SarvamError('Online processing isn’t configured on the Eaves server. Built-in phrases still work.', 503)
    if (reason === 'counter') throw new SarvamError('Eaves could not check the request limit. Try again shortly.', 503)
    if (reason === 'day') throw new SarvamError('Today’s shared limit is reached. It resets at midnight UTC. Offline phrases still work.', 429)
    throw new SarvamError(friendly[res.status] ?? `Sarvam returned an error (${res.status}).`, res.status)
  }
  return res.json() as Promise<T>
}

/** Saaras: up to 30 seconds. "transcribe" keeps the language, "translate" returns English. */
export function transcribe(file: Blob, mode: 'transcribe' | 'translate', language = 'unknown') {
  const form = new FormData()
  const type = file.type.split(';')[0] || 'audio/wav'
  form.append('file', file, `clip.${type.includes('webm') ? 'webm' : type.includes('mp4') ? 'mp4' : 'wav'}`)
  form.append('model', 'saaras:v4')
  form.append('mode', mode)
  form.append('language_code', language)
  return post<{ transcript: string; language_code: string | null; language_probability?: number }>('/speech-to-text', form)
}

/** Language pairs outside Mayura use a constrained translation task. */
export const translate = (input: string, from: string, to: string) => {
  const data = { input: input.slice(0,1000), from, to }
  const direct = (from === 'auto' || from === 'en-IN' || canTranslate(from)) && (to === 'en-IN' || canTranslate(to))
  const reply = direct ? post<{translated_text:string}>('/translate', data).then(o => o.translated_text) : post<{translation:string}>('/world', data).then(o => o.translation)
  return reply.then(out => {
    // An unchanged sentence is not a translation, so it is never shown as one.
    if (!out?.trim() || (from !== to && out.trim().toLowerCase() === data.input.trim().toLowerCase()))
      throw new SarvamError('That did not translate. Try again or rephrase it.', 502)
    return out
  })
}
export const romanise = (input:string, from:string) =>
  post<{transliterated_text:string}>('/transliterate',{ input:input.slice(0,1000),from }).then(o => o.transliterated_text)
export const tts = (text:string, to:string) =>
  post<{audios:string[]}>('/text-to-speech',{ input:text.slice(0,1000),to }).then(o => o.audios[0] ?? '')
export interface Term { native: string; roman: string; meaning: string }
export const usefulTerms = (transcript:string, from:string) =>
  post<{terms:Term[]}>('/terms',{ input:transcript.slice(0,3000),from }).then(o => o.terms.slice(0,5))
export const scanImage = (input:string) => post<{text:string; language:string; clear:boolean; box?:number[]; by?:string}>('/scan',{input})
/** Document AI: a menu, form or full page, in reading order. */
export const scanPage = (input: string) => post<{ text: string; language: string; clear: boolean; box?:number[]; by?: string }>('/document', { input })
interface Choice { choice: string; confidence: number; probabilities: Record<string, number> }
export interface Decision { language: Choice; scene: Choice }
/** Prism: a probability for each language and situation, judged from the words alone. */
export const decide = (transcript: string) => post<{ answers: Decision }>('/decide', { input: transcript.slice(0, 1000) }).then(o => o.answers)
