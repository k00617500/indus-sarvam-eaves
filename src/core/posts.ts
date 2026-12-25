import { pinLabel, roundPin, type Point } from './map'

export interface Post {
  at: number
  caption: string
  language: string
  phrase: string
  photo?: string
  pin?: Point
  /** Who wrote it, as they chose to name themselves. */
  by?: string
  liked?: boolean
  reposted?: boolean
  replies?: { at: number; text: string }[]
}

/** Every #tag or @mention used, most used first. */
export function tagsIn(texts: string[]) {
  const n = new Map<string, number>()
  for (const t of texts) for (const m of t.match(/[#@][\p{L}\p{M}\p{N}_]+/gu) ?? []) n.set(m.toLowerCase(), (n.get(m.toLowerCase()) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1]).map(x => x[0])
}

export function readPost(input: unknown): Post | null {
  if (!input || typeof input !== 'object') return null
  const { at, caption, language, phrase, photo, pin, by, liked, reposted, replies } = input as Post
  if (by !== undefined && (typeof by !== 'string' || by.length > 60)) return null
  if (replies !== undefined && (!Array.isArray(replies) || replies.length > 100 ||
      !replies.every(r => r && Number.isSafeInteger(r.at) && typeof r.text === 'string' && r.text.length <= 500))) return null
  if (!Number.isSafeInteger(at) || at < 0 || at > 8640000000000000 ||
      typeof caption !== 'string' || caption.length > 500 || typeof language !== 'string' || language.length > 100 ||
      typeof phrase !== 'string' || phrase.length > 1000 || !(caption.trim() || phrase.trim())) return null
  if (photo !== undefined && (typeof photo !== 'string' || photo.length > 500000 ||
      !/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(photo))) return null
  if (pin !== undefined && (!pin || !Number.isFinite(pin.lat) || !Number.isFinite(pin.lon) || Math.abs(pin.lat)>90 || Math.abs(pin.lon)>180)) return null
  return { at, caption, language, phrase, photo, pin: pin && roundPin(pin),
    ...(by ? { by } : {}), ...(liked === true ? { liked } : {}), ...(reposted === true ? { reposted } : {}), ...(replies?.length ? { replies: replies.map(r => ({ at: r.at, text: r.text })) } : {}) }
}
export const postText = (p: Post) => [p.caption, p.phrase && [p.language, p.phrase].filter(Boolean).join(' · '), p.pin && pinLabel(p.pin)].filter(Boolean).join('\n')

// Translation handoff stays in memory and never goes in a URL.
let draft: Pick<Post, 'language' | 'phrase' | 'pin'> | undefined
export function preparePost(language: string, phrase: string, pin?: Point) { draft = { pin:pin && roundPin(pin), language, phrase: phrase.slice(0,1000) } }
export function peekPost() { return draft }
export function clearDraft() { draft = undefined }
