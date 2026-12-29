import { LEVELS } from './ladder'
import { isGender, isVoice, type Gender } from './voices'
import type { Term } from '../providers/sarvam'
import type { Said, Scene } from '../content/phrases'
import type { Beta, Hearing } from './learn'
import { validCoach, type Coach, type Drill } from './coach'
import { isAnimal } from './animals'
import { adopt } from './adopt'
import type { Climb } from './ladder'
import { priorFor } from './cities'
import { type Lang } from './places'

export type Mode = 'recognise' | 'produce'
export interface Skill { p: number; tries: number; last: number; v: number }
export interface Attempt { id: string; lang: Lang; mode: Mode; correct: boolean; assisted: boolean; scene: Scene | null; at: number; /** Estimate just before answering, to check the model. */ was?: number; /** The wrong phrase chosen, if any. */ picked?: string; /** The kind of practice. */ drill?: Drill }
/** A translation the person corrected. Eaves uses theirs from then on. */
export interface Taught { from: string; to: string; source: string; native: string; at: number }
export interface Saved extends Term { lang: Lang; at: number }
export interface Translation {
  lang: string; source: string; native: string; roman: string; at: number; from?: string; archived?: boolean
  /** A recording made in Listen. Its sound is stored under `clip:<at>` on this device. */
  seconds?: number; peaks?: number[]
}
/** Recent keeps this many. The oldest that are not archived go first. */
export const KEEP = 60
/** A place the person named on the map. It never leaves the device. */
export interface Spot { name: string; icon: 'home' | 'work' | 'study' | 'star'; lat: number; lon: number; at: number }
export interface Profile {
  uiLanguage?: string
  name: string; handle: string; nationality?: string; native: string; also: string[]; target: Lang | ''; targets: Lang[]
  purposes: string[]; level: 'beginner' | 'intermediate' | 'advanced'; minutes: number; place: string
  /** The hand this person signs with. Asked on the Signs page. */
  hand?: 'left' | 'right'
  /** A small photo kept on this device. */
  avatar?: string
  /** The animal shown when there is no photo. Shared with posts and scores. */
  animal?: string
  /** Only sorts the list of voices. Never sent anywhere. */
  gender?: Gender
  /** The Sarvam voice that reads aloud. */
  voice?: string
  /** Random secret that proves a public handle is yours. Made only when you first share. */
  account?: string
}
export interface Data {
  version: 2
  onboarded: boolean
  profile: Profile
  theme: 'dark'
  /** Short tones for answers and recording. */
  sound: boolean
  heard: Hearing[]
  /** What the person told us a detected language really was: fixes[detected][actual] = times. */
  fixes: Record<string, Record<string, number>>
  words: Record<string, Record<string, number>>
  book: Record<string, Said>
  skills: Record<string, Skill>
  scenes: Record<string, Partial<Record<Scene, Beta>>>
  attempts: Attempt[]
  /** What reinforcement learning found out about how this person learns. */
  coach: Coach
  taught: Taught[]
  saved: Saved[]
  history: Translation[]
  spots: Spot[]
  /** Sign letters the camera check has accepted. */
  signs: string[]
  /** Where the assistant button sits, as shares of the page, and whether it is shown. */
  floater: { x: number; y: number; hidden: boolean }
  /** Points and finished goals, by day. */
  days: Record<string, { xp: number; done: string[]; /** Points of the daily challenge. */ best?: number; /** Listened, scanned or translated that day. */ caught?: boolean }>
  /** When each friend's chat was last read on this device. */
  seen: Record<string, number>
  /** Handles this person does not want to see. */
  hidden: string[]
  /** Places set up from a photo or a recording. */
  visited: { place: string; lang: string; at: number }[]
  /** Challenge levels, points and stars, by language. */
  ladder: Record<string, Climb>
}
/** Retain the active language and at most three others, without touching their learning history. */
export function focusLanguages(target: Lang | '', targets: Lang[]): Lang[] {
  const unique = [...new Set(targets)]
  if (target && !unique.includes(target)) unique.push(target)
  if (unique.length <= 4) return unique
  return target && unique.indexOf(target) >= 4 ? [...unique.slice(0, 3), target] : unique.slice(0, 4)
}
/** Remove language-specific learning progress; saved phrases, translations and shared totals are retained. */
export function clearLanguageProgress(data: Data, lang: Lang): Data {
  const without = <T,>(items: Record<string, T>) => Object.fromEntries(Object.entries(items).filter(([key]) => key !== lang))
  return { ...data, ladder: without(data.ladder), scenes: without(data.scenes), words: without(data.words),
    skills: Object.fromEntries(Object.entries(data.skills).filter(([key]) => !key.startsWith(lang + ':'))),
    attempts: data.attempts.filter(attempt => attempt.lang !== lang) }
}
export const EMPTY: Data = {
  version: 2, onboarded: false, theme: 'dark', sound: true,
  profile: { name: '', handle: '', nationality: '', native: '', also: [], target: '', targets: [], purposes: [], level: 'beginner', minutes: 5, place: 'Worldwide' },
  heard: [], fixes: {}, words: {}, book: {}, skills: {}, scenes: {}, attempts: [], coach: {}, taught: [], saved: [], history: [], spots: [], signs: [], ladder: {}, floater: { x: 1, y: 1, hidden: false }, days: {}, visited: [], seen: {}, hidden: [],
}

export const PURPOSES: Record<string, { label: string; scenes: Scene[] }> = {
  travel: { label: 'Travel and getting around', scenes: ['way', 'ride', 'market'] },
  education: { label: 'Education', scenes: ['greet', 'follow'] },
  skill: { label: 'Learning a new skill', scenes: ['greet', 'market'] },
  daily: { label: 'Everyday communication', scenes: ['market', 'food', 'greet'] },
  work: { label: 'Work', scenes: ['follow', 'greet'] },
  culture: { label: 'Cultural exploration', scenes: ['food', 'greet'] },
  social: { label: 'Meeting people', scenes: ['greet', 'food'] },
  relocation: { label: 'Moving here', scenes: ['stay', 'market', 'ride'] },
}

/** Accepts only what looks like our own data, so an imported file cannot break the app. */
export function parseData(json: string | null): Data | null {
  if (!json || json.length > 3_000_000) return null
  let raw: unknown
  try { raw = JSON.parse(json) } catch { return null }
  const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
  if (!isObject(raw) || raw.version !== 2) return null
  const out = { ...EMPTY } as unknown as Record<string, unknown>
  for (const [k, fallback] of Object.entries(EMPTY)) {
    const v = raw[k]
    if (Array.isArray(fallback) ? Array.isArray(v) : isObject(fallback) ? isObject(v) : typeof v === typeof fallback) out[k] = v
  }
  const d = out as unknown as Data
  const profile = { ...EMPTY.profile, ...d.profile }
  if (profile.animal === 'fruit-bat') profile.animal = 'tiger'
  // The langur made way for the panda.
  if (profile.animal === 'langur') profile.animal = 'panda'
  // Any city on the list may be chosen. Its language may need a name first.
  const known = typeof profile.place === 'string' ? priorFor(profile.place) : {}
  if (!Object.keys(known).length) profile.place = EMPTY.profile.place
  Object.keys(known).forEach(adopt)
  if (typeof profile.target !== 'string' || (profile.target && !adopt(profile.target))) profile.target = ''
  const savedTargets = Array.isArray(profile.targets) ? profile.targets.filter((l): l is Lang => typeof l === 'string' && adopt(l)) : []
  profile.targets = focusLanguages(profile.target, savedTargets)
  if (profile.avatar && !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(profile.avatar)) delete profile.avatar
  if (profile.animal && !isAnimal(profile.animal)) delete profile.animal
  if (!isGender(profile.gender)) delete profile.gender
  if (profile.hand !== 'left' && profile.hand !== 'right') delete profile.hand
  if (!isVoice(profile.voice)) delete profile.voice
  if (profile.account && !/^[a-f0-9]{48}$/.test(profile.account)) delete profile.account
  if (typeof profile.native !== 'string') profile.native = ''
  profile.nationality = typeof profile.nationality === 'string' ? profile.nationality.slice(0,50) : ''
  profile.also = Array.isArray(profile.also) ? [...new Set(profile.also.filter(k => typeof k === 'string' && k !== profile.native))].slice(0,2) : []
  if (!Array.isArray(profile.purposes)) profile.purposes = []
  const texts = (o: unknown, keys: string[]) => isObject(o) && keys.every(k => typeof o[k] === 'string')
  const num = (x: unknown, min: number, max: number) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max
  const pick = <V,>(o: unknown, ok: (v: unknown) => boolean) => Object.fromEntries(Object.entries(isObject(o) ? o : {}).filter(([, v]) => ok(v))) as Record<string, V>
  return {
    ...d, profile, theme: 'dark',
    book: pick<Said>(d.book, v => texts(v, ['native', 'roman'])),
    skills: pick<Skill>(d.skills, v => isObject(v) && num(v.p, 0, 1) && num(v.tries, 0, 1e9) && num(v.last, 0, 1e15)),
    scenes: pick(Object.fromEntries(Object.entries(d.scenes).map(([k, v]) => [k, pick(v, b => isObject(b) && num(b.a, 1, 1e6) && num(b.b, 1, 1e6))])), isObject),
    fixes: pick(Object.fromEntries(Object.entries(d.fixes).map(([k, v]) => [k, pick(v, n => num(n, 1, 1e9))])), isObject),
    words: pick(Object.fromEntries(Object.entries(d.words).map(([k, v]) => [k, pick(v, n => num(n, 1, 1e9))])), isObject),
    saved: d.saved.filter(s => texts(s, ['native', 'roman', 'meaning', 'lang']) && adopt(s.lang)),
    history: d.history.filter(h => texts(h, ['native', 'roman', 'source', 'lang']) && typeof h.at === 'number' && /^[a-z]{2,4}(-[A-Z]{2})?$/.test(h.lang)),
    attempts: d.attempts.filter(a => isObject(a) && typeof a.at === 'number'),
    coach: validCoach(d.coach), taught: d.taught.filter(t => texts(t, ['from', 'to', 'source', 'native']) && num(t.at, 0, 1e15)).slice(-300),
    spots: d.spots.filter(s => isObject(s) && typeof s.name === 'string' && num(s.lat, -90, 90) && num(s.lon, -180, 180) && num(s.at, 0, 1e15) && ['home', 'work', 'study', 'star'].includes(s.icon)),
    signs: [...new Set(d.signs.filter(s => typeof s === 'string' && /^[A-Z]$|^p:[a-z0-9-]{2,30}$/.test(s)))],
    ladder: pick<Climb>(d.ladder, v => isObject(v) && Number.isInteger(v.level) && num(v.level, 1, LEVELS) && num(v.xp, 0, 1e6) && isObject(v.stars) && Object.values(v.stars).every(s => num(s, 0, 3))),
    floater: num(d.floater.x, 0, 1) && num(d.floater.y, 0, 1) ? { x: d.floater.x, y: d.floater.y, hidden: d.floater.hidden === true } : EMPTY.floater,
    days: pick(Object.fromEntries(Object.entries(d.days).filter(([k]) => /^\d{4}-\d\d-\d\d$/.test(k)).slice(-400)), v => isObject(v) && num(v.xp, 0, 1e5) && Array.isArray(v.done) && v.done.every(x => typeof x === 'string') && (v.best === undefined || num(v.best, 0, 1e5))),
    seen: pick<number>(d.seen, v => num(v, 0, 1e15)), hidden: d.hidden.filter(h => typeof h === 'string' && h.length <= 24).slice(-500),
    visited: d.visited.filter(v => texts(v, ['place', 'lang']) && num(v.at, 0, 1e15)).slice(-50),
    heard: d.heard.filter(h => isObject(h) && typeof h.probability === 'number'),
  }
}

export const dayKey = (at: number) => {
  const d = new Date(at)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
