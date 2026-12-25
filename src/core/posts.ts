import { pinLabel, roundPin, type Point } from './map'

export interface Post {
  at: number
  caption: string
  language: string
  phrase: string
  photo?: string
  pin?: Point
}

export function readPost(input: unknown): Post | null {
  if (!input || typeof input !== 'object') return null
  const { at, caption, language, phrase, photo, pin } = input as Post
  if (!Number.isSafeInteger(at) || at < 0 || at > 8640000000000000 ||
      typeof caption !== 'string' || caption.length > 500 || typeof language !== 'string' || language.length > 100 ||
      typeof phrase !== 'string' || phrase.length > 1000 || !(caption.trim() || phrase.trim())) return null
  if (photo !== undefined && (typeof photo !== 'string' || photo.length > 500000 ||
      !/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(photo))) return null
  if (pin !== undefined && (!pin || !Number.isFinite(pin.lat) || !Number.isFinite(pin.lon) || Math.abs(pin.lat)>90 || Math.abs(pin.lon)>180)) return null
  return { at, caption, language, phrase, photo, pin: pin && roundPin(pin) }
}
export const postText = (p: Post) => [p.caption, p.phrase && [p.language, p.phrase].filter(Boolean).join(' · '), p.pin && pinLabel(p.pin)].filter(Boolean).join('\n')

// Translation handoff stays in memory and never goes in a URL.
let draft: Pick<Post, 'language' | 'phrase'> | undefined
export function preparePost(language: string, phrase: string) { draft = { language, phrase: phrase.slice(0,1000) } }
export function peekPost() { return draft }
export function clearDraft() { draft = undefined }
