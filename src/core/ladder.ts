import { PACKS, PHRASES, type Phrase, type Said } from '../content/phrases'
import type { Lang } from './places'

/** Challenge levels: fifty for each language. Every ten levels ask for more, with less time. */
export type Kind = 'meaning' | 'reverse' | 'listen' | 'build' | 'type'
export interface Question { kind: Kind; phrase: Phrase; native: string; roman: string; options: string[]; answer: string }
export interface Climb { /** The next level to play. */ level: number; xp: number; stars: Record<string, number> }
export const LEVELS = 50, HEARTS = 3
export const START: Climb = { level: 1, xp: 0, stars: {} }
export const TIERS = [
  { name: 'Easy', about: 'Read it and choose the meaning.', kinds: ['meaning', 'meaning', 'reverse'] },
  { name: 'Intermediate', about: 'Hear it without seeing it.', kinds: ['listen', 'reverse', 'meaning'] },
  { name: 'Average', about: 'Put the words in order.', kinds: ['build', 'listen', 'reverse'] },
  { name: 'Difficult', about: 'Type it with no hints.', kinds: ['type', 'build', 'listen'] },
  { name: 'Extreme', about: 'Type and listen, with far less time.', kinds: ['type', 'listen', 'type'] },
] as const satisfies readonly { name: string; about: string; kinds: readonly Kind[] }[]
export const tierOf = (level: number) => Math.min(TIERS.length - 1, Math.floor((level - 1) / 10))
export const secondsFor = (level: number, kind: Kind) => Math.round((kind === 'type' ? 32 : kind === 'build' ? 26 : 18) - ((level - 1) % 10) * .8 - (tierOf(level) === 4 ? 6 : 0))
export const questionsIn = (level: number) => 8 + Math.floor(((level - 1) % 10) / 4)

/** Right answers earn more on higher tiers, with a bonus for speed and for answers in a row. */
export const pointsFor = (level: number, share: number, row: number) => 10 * (tierOf(level) + 1) + Math.round(5 * Math.max(0, Math.min(1, share))) + Math.min(10, Math.max(0, row - 1) * 2)
export const starsFor = (hearts: number) => Math.max(0, Math.min(3, hearts))

/** A small steady random source, so two people on the same seed get the same questions. */
export function dice(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 } }
const mix = <X,>(list: readonly X[], random: () => number) => list.map(v => [random(), v] as const).sort((a, b) => a[0] - b[0]).map(p => p[1])
export const plain = (s: string) => s.replace(/[đĐ]/g, 'd').normalize('NFD').replace(/(?<=\p{Script=Latin})\p{M}/gu, '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim()

/** `book` holds the lessons this device made online, by "language:phrase". */
export function makeLevel(lang: Lang, level: number, random: () => number = Math.random, book: Record<string, Said> = {}, focus: string[] = [], meaning?: (phrase: Phrase)=>string): Question[] {
  const pack: Partial<Record<string, Said>> = PACKS[lang] ?? Object.fromEntries(PHRASES.flatMap(p => { const line = book[`${lang}:${p.id}`]; return line ? [[p.id, line]] : [] })), all = PHRASES.filter(p => pack[p.id]).map(p=>meaning ? {...p,en:meaning(p)} : p)
  if (all.length < 5) return []
  // Later levels in a tier reach further into the phrase list.
  const reach = all.slice(0, Math.max(8, Math.ceil(all.length * Math.min(1, .35 + level * .035)))), kinds: readonly Kind[] = TIERS[tierOf(level)]!.kinds
  const priority = focus.map(id => all.find(p => p.id === id)).filter((p): p is Phrase => !!p).slice(0, 4)
  const list = mix([...priority, ...mix(reach.filter(p => !priority.includes(p)), random).slice(0, questionsIn(level) - priority.length)], random)
  return Array.from({ length: questionsIn(level) }, (_, i) => {
    const phrase = list[i % list.length]!, { native, roman } = pack[phrase.id]!
    let kind = kinds[i % kinds.length]!
    const tiles = native.replace(/[.?!।？！。]/g, '').split(/\s+/).filter(Boolean)
    if (kind === 'build' && tiles.length < 3) kind = 'reverse'
    const others = (f: (p: Phrase) => string, right: string) => [...new Set(mix(all, random).map(f).filter(v => v !== right))].slice(0, 3)
    if (kind === 'build') { const extra = mix(all.filter(p => p.id !== phrase.id).flatMap(p => pack[p.id]!.native.replace(/[.?!।？！。]/g, '').split(/\s+/)), random).filter(w => w && !tiles.includes(w)).slice(0, 2); return { kind, phrase, native, roman, options: mix([...tiles, ...extra], random), answer: tiles.join(' ') } }
    if (kind === 'type') return { kind, phrase, native, roman, options: [], answer: native }
    if (kind === 'reverse') return { kind, phrase, native, roman, options: mix([native, ...others(p => pack[p.id]!.native, native)], random), answer: native }
    return { kind, phrase, native, roman, options: mix([phrase.en, ...others(p => p.en, phrase.en)], random), answer: phrase.en }
  })
}
/** Typed answers may use the script or Latin letters. Case, accents and punctuation do not matter. */
export const isRight = (q: Question, given: string) => { const g = plain(given); return !!g && (g === plain(q.answer) || (q.kind === 'type' && g === plain(q.roman))) }

/** Points are kept only for the best run of a level, so repeating an easy one does not climb the board. */
export function climbed(c: Climb, level: number, earned: number, hearts: number): Climb & { gained: number } {
  const stars = starsFor(hearts), before = c.stars[level] ?? 0
  const gained = !stars ? 0 : before === 0 ? earned : Math.round(earned * Math.max(0, stars - before) / 6)
  return { level: stars && level === c.level ? Math.min(LEVELS, level + 1) : c.level, xp: c.xp + gained, stars: stars > before ? { ...c.stars, [level]: stars } : c.stars, gained }
}
export const totalXp = (all: Record<string, Climb>) => Object.values(all).reduce((n, c) => n + c.xp, 0)
export const topLevel = (all: Record<string, Climb>) => Math.max(0, ...Object.values(all).map(c => Object.keys(c.stars).length))
