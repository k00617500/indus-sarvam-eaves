import { canTranslate } from '../core/support'
import type { Clip } from '../core/clip'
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
  502: 'No reliable result came back. Try again, or send something shorter or clearer.',
  429: 'Too many requests. Wait a minute and try again.',
  503: 'The speech or translation service is temporarily unavailable. Try again shortly.',
}

/** The computer this runs on may have its own gateway while the app is being worked on. */
const gatewayNow = () => (typeof location !== 'undefined' && location.origin==='http://localhost' && process.env.EXPO_PUBLIC_LOCAL_GATEWAY==='1' ? `http://127.0.0.1:${process.env.EXPO_PUBLIC_LOCAL_PORT || 48163}/api` : API)

/** What went wrong, in words for the person. */
async function problem(res: Response) {
  const reason = await res.json().then((j: { reason?: string }) => j.reason, () => undefined)
  if (reason === 'configuration') return new SarvamError('Online processing isn’t configured on the Eaves server. Built-in phrases still work.', 503)
  if (reason === 'voice') return new SarvamError('The voice for this language did not answer. Try again in a moment.', 503)
  if (reason === 'voice_rate') return new SarvamError('The online voices for this language are used up for now. You can still read the words, and sound comes back when the limit resets.', 429)
  if (reason === 'words') return new SarvamError('The permission sentence did not come through clearly. Read it exactly as written, in a quiet room, close to the microphone.', 422)
  if (reason === 'consent') return new SarvamError('Your spoken permission has to be checked again. Make your voice once more in Your voice.', 403)
  if (reason === 'counter') return new SarvamError('Eaves could not check the request limit. Try again shortly.', 503)
  if (reason === 'day') return new SarvamError('Today’s shared limit is reached. It resets at midnight UTC. Offline phrases still work.', 429)
  return new SarvamError(friendly[res.status] ?? `Sarvam returned an error (${res.status}).`, res.status)
}

async function post<T>(path: string, body: object | FormData, signal?: AbortSignal): Promise<T> {
  const form = body instanceof FormData
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), path === '/hear' ? 75_000 : path === '/text-to-speech' ? 58_000 : 60_000), cancel = () => abort.abort()
  if (signal?.aborted) abort.abort()
  else signal?.addEventListener('abort', cancel, { once: true })
  let res: Response
  try {
    const gateway = gatewayNow()
    const send = (base: string) => fetch(base + path, {
      method: 'POST',
      headers: { 'x-eaves': '1', ...(form ? {} : { 'content-type': 'application/json' }) },
      body: form ? body : JSON.stringify(body),
      signal: abort.signal,
    })
    // When the gateway on this computer is off, the hosted one answers, so a local copy keeps working.
    res = await send(gateway).catch(e => { if (gateway === API || abort.signal.aborted) throw e; return send(API) })
    if (!res.ok) {
      throw await problem(res)
    }
    return await res.json().catch(() => { throw new SarvamError('The answer was not readable. Check your connection and try again.', 502) }) as T
  } catch (error) {
    if (error instanceof SarvamError && !abort.signal.aborted) throw error
    throw new SarvamError(signal?.aborted ? 'Canceled' : 'Could not reach the service. Check your connection and try again.', 0)
  } finally {
    clearTimeout(timer); signal?.removeEventListener('abort', cancel)
  }
}

export interface Listening {
  sarvam: { transcript: string; code: string; sure: number } | null
  second: { transcript: string; roman: string; english: string; languages: { code: string; confidence: number }[]; segments: { text: string; code: string }[]; by?: string } | null
}
/** Sends one recording. Saaras writes it down, and Sarvam 105B steps in when Saaras is unsure. */
export function hear(clip: Clip, language = 'unknown', signal?: AbortSignal) {
  const form = new FormData()
  form.append('file', clip.file, 'clip.wav')
  form.append('language_code', language === 'en' ? 'en-IN' : language)
  return post<Listening>('/hear', form, signal)
}
/** Where a photo was taken, when the words or a landmark in it show that. */
export interface SeenPlace { city: string; region: string; country: string; clue: string }
export interface Region { box: number[] | null; text: string; code: string; confidence: number | null; clear: boolean; translation: string }
/** Finds each block of text in a photo, with its place, language and translation. */
export const see = (input: string, to: string, signal?: AbortSignal) => post<{ regions: Region[]; about: string; by: string; place?: SeenPlace | null }>('/see', { input, to }, signal)
/** Speech in the person's own voice, in English and the Indian languages Sarvam can copy a voice into. */
export const myVoice = (text: string, to: string, sample: string, pass: string) => post<{ audio: string; by: string }>('/my-voice', { input: text.slice(0, 1000), to, sample, pass })
/** Checks that the recording says the permission sentence. */
export const enrolVoice = (sample: string) => post<{ pass: string }>('/enrol', { sample })
/** Speech as clean text, by Sarvam Dictate. */
export const dictate = (clip: Clip) => { const form = new FormData(); form.append('file', clip.file, 'clip.wav'); form.append('language_code', 'unknown'); return post<{ text: string }>('/dictate', form).then(o => o.text.trim()) }
/** Sarvam's own check of which language some words are in. It also knows Indian languages written in Latin letters. */
export const identifyOnline = (input: string) => post<{ language_code: string | null; script_code: string | null }>('/identify', { input: input.slice(0, 1000) }).then(o => o.language_code ?? '')
export interface Assisted { reply: string; action: string; value: string }
export const assist = (input: string) => post<Assisted>('/assist', { input: input.slice(-6000) })

/** Language pairs outside Mayura use a constrained translation task. */
/** Translations the model itself was not sure of, so the page can call them a first draft. */
const rough = new Set<string>()
export const isRough = (text: string) => rough.has(text)
const pendingTranslations = new Map<string,Promise<string>>()
export const translate = (input:string, from:string, to:string) => {
  const key=JSON.stringify([input,from,to])
  const pending=pendingTranslations.get(key)
  if(pending)return pending
  const task=requestTranslation(input,from,to).finally(()=>pendingTranslations.delete(key))
  pendingTranslations.set(key,task)
  return task
}
const requestTranslation = (input: string, from: string, to: string) => {
  const data = { input: input.slice(0,1000), from, to }
  const direct = (from === 'auto' || from === 'en-IN' || canTranslate(from)) && (to === 'en-IN' || canTranslate(to))
  const reply = direct ? post<{translated_text:string}>('/translate', data).then(o => o.translated_text) : post<{translation:string; sure?:number}>('/world', data).then(o => { if ((o.sure ?? 0) < .6) rough.add(o.translation); return o.translation })
  return reply.then(out => {
    // An unchanged sentence is not a translation, so it is never shown as one.
    if (!out?.trim() || (from !== to && out.trim().toLowerCase() === data.input.trim().toLowerCase()))
      throw new SarvamError('That did not translate. Try again or rephrase it.', 502)
    return out
  })
}
export const romanise = (input:string, from:string) =>
  post<{transliterated_text:string}>('/transliterate',{ input:input.slice(0,1000),from }).then(o => o.transliterated_text)
export const tts = (text:string, to:string, voice = '',region='', said?: (by: string) => void) =>
  post<{audios:string[]; by?: string}>('/text-to-speech',{ input:text.slice(0,1000),to,...(region && {region}),...(voice && { voice }) }).then(o => { if (!o.audios?.[0]) throw new SarvamError('No sound came back. Try again.', 502); said?.(o.by ?? 'sarvam'); return o.audios[0] })
/** A line that ships with the app: an audiobook turn or a phrase from a pack. */
export type Built = { k: 'e'; i: number; n: number } | { k: 'p'; i: string }
/** Speech for a built-in line. The server keeps these sounds, so most of them arrive at once. */
export async function clip(line: Built, to: string, voice = '', said?: (by: string) => void): Promise<string> {
  const q = new URLSearchParams({ ...Object.fromEntries(Object.entries(line).map(([k, v]) => [k, String(v)])), l: to, ...(voice && { v: voice }) })
  const res = await fetch(`${gatewayNow()}/clip?${q}`, { headers: { 'x-eaves': '1' }, signal: AbortSignal.timeout(58_000) }).catch(() => { throw new SarvamError('Could not reach the service. Check your connection and try again.', 0) })
  if (!res.ok) throw await problem(res)
  if (!/^audio\//.test(res.headers.get('content-type') ?? '')) throw new SarvamError('This sound is not ready.', 404)
  said?.(res.headers.get('x-voice') ?? 'sarvam')
  const bytes = new Uint8Array(await res.arrayBuffer().catch(() => { throw new SarvamError('Could not reach the service. Check your connection and try again.', 0) }))
  let text = ''
  for (let i = 0; i < bytes.length; i += 8190) text += btoa(String.fromCharCode(...bytes.subarray(i, i + 8190)))
  return text
}
export interface Term { native: string; roman: string; meaning: string }
export const usefulTerms = (transcript:string, from:string) =>
  post<{terms:Term[]}>('/terms',{ input:transcript.slice(0,3000),from }).then(o => o.terms.slice(0,5))
/** Document AI: a menu, form or full page, in reading order. */
export const scanPage = (input: string) => post<{ text: string; language: string; clear: boolean; by?: string }>('/document', { input })
interface Choice { choice: string; confidence: number; probabilities: Record<string, number> }
export interface Decision { language: Choice; scene: Choice }
/** Prism: a probability for each language and situation, judged from the words alone. */
export const decide = (transcript: string) => post<{ answers: Decision }>('/decide', { input: transcript.slice(0, 1000) }).then(o => o.answers)

export const lesson = (to: string, input: string, signal?: AbortSignal) =>
  post<{ lines: Record<string, { native: string; roman: string }>; by: string; sure?: number }>('/lesson', { to, input }, signal)

export const convert = (body: { mode: string; input: string; to?: string; from?:string }, signal?: AbortSignal) =>
  post<{ text: string; /** Lines left as they were, because their translation changed a number. */ kept?: number; blocks?:{text:string;box?:number[]}[] }>('/convert', body, signal)
export const examples = (to: string, level: number, topic: string, signal?: AbortSignal, from?: string) =>
  post<{ lines: { native: string; roman: string; meaning: string }[] }>('/examples', { to, level, topic, from }, signal)

export const episode = (to:string,from:string,level:string,topic:string,signal:AbortSignal) =>
  post<{turns:string[];languages:string[]}>('/episode',{to,from,level,topic},signal)
