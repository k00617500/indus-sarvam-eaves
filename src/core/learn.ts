import type { Lang } from './places'

/**
 * Bayesian Knowledge Tracing. These four numbers are assumptions for yes/no tasks,
 * not measurements from real learners.
 */
export const BKT = { version: 1, start: 0.2, learn: 0.12, guess: 0.2, slip: 0.1 }
const clamp = (p: number) => Math.min(1, Math.max(0, Number.isFinite(p) ? p : 0))
export function trace(p: number, correct: boolean): number {
  const { learn, slip, guess } = BKT
  const prior = clamp(p)
  const hit = correct ? prior * (1 - slip) : prior * slip
  const miss = correct ? (1 - prior) * guess : (1 - prior) * (1 - guess)
  const posterior = hit + miss > 0 ? hit / (hit + miss) : prior
  return clamp(posterior + (1 - posterior) * learn)
}

export interface Beta { a: number; b: number }

/** Small seeded generator, so scene choice can be tested. */
export function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Marsaglia and Tsang gamma sampler, used to draw from a Beta distribution. */
function gamma(k: number, random: () => number): number {
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d)
  for (;;) {
    const x = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
    const v = (1 + c * x) ** 3
    if (v > 0 && Math.log(1 - random()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v
  }
}

export interface SceneInfo<S> { scene: S; due: number; total: number; goal: boolean; last: boolean }

export interface Draw<S> { scene: S; theta: number; score: number }
/** One round of the choice below, with every score, so the Algorithms page can show it. */
export function drawScenes<S extends string>(scenes: SceneInfo<S>[], posteriors: Partial<Record<S, Beta>>, random = Math.random): Draw<S>[] {
  return scenes.map(s => {
    const p = posteriors[s.scene] ?? { a: 1, b: 1 }
    const x = gamma(p.a, random), theta = x / (x + gamma(p.b, random))
    return { scene: s.scene, theta, score: 1 - theta + (s.total ? (0.6 * s.due) / s.total : 0) + (s.goal ? 0.35 : 0) - (s.last ? 0.5 : 0) }
  })
}

/**
 * Thompson sampling over scenes. theta is a draw of how often you succeed there;
 * low draws rank first, nudged by weak phrases, your goals and variety.
 */
export function pickScene<S extends string>(scenes: SceneInfo<S>[], posteriors: Partial<Record<S, Beta>>, random = Math.random): S {
  return drawScenes(scenes, posteriors, random).reduce((a, b) => (b.score > a.score ? b : a)).scene
}

export interface Hearing { language: string; probability: number }

/**
 * Bayes: the place gives the starting belief, each clip is evidence. A detector
 * that says "Tamil, 0.9" makes Tamil far likelier without ruling the rest out.
 */
export function believe(prior: Partial<Record<Lang, number>>, langs: readonly Lang[], heard: Hearing[]): { lang: Lang; p: number }[] {
  const scores = langs.map(lang => ({ lang, p: prior[lang] ?? 0.02 }))
  for (const h of heard) {
    const sure = Math.min(0.97, Math.max(0.3, h.probability))
    for (const s of scores) s.p *= s.lang === h.language ? sure : (1 - sure) / (langs.length - 1)
    const sum = scores.reduce((a, s) => a + s.p, 0)
    for (const s of scores) s.p /= sum
  }
  const sum = scores.reduce((a, s) => a + s.p, 0)
  return scores.map(s => ({ lang: s.lang, p: s.p / sum })).sort((a, b) => b.p - a.p)
}

/** Letters and vowel signs only, so punctuation and spacing do not count. */
export const words = (s: string): string[] => s.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []

/** 1 is identical, 0 is nothing alike (edit distance over the longer length). */
export function similarity(a: string, b: string): number {
  const x = [...words(a).join('')], y = [...words(b).join('')]
  if (!x.length || !y.length) return 0
  let row = y.map((_, j) => j + 1)
  x.forEach((cx, i) => {
    let diag = i, left = i + 1
    row = row.map((up, j) => {
      left = Math.min(up + 1, left + 1, diag + (cx === y[j] ? 0 : 1))
      diag = up
      return left
    })
  })
  return 1 - row.at(-1)! / Math.max(x.length, y.length)
}

/** Text mining: the words heard most around you, which are worth learning first. */
export function countWords(counts: Record<string, number>, transcript: string): Record<string, number> {
  const next = { ...counts }
  for (const w of words(transcript)) if ([...w].length > 1) next[w] = (next[w] ?? 0) + 1
  return next
}
export const topWords = (counts: Record<string, number>, n = 8) =>
  Object.entries(counts).filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).slice(0, n)

/** Nearest city by great-circle distance (1-nearest-neighbour). Works with no map service. */
export function nearest<T extends { lat: number; lon: number }>(spots: T[], lat: number, lon: number): { spot: T; km: number } {
  const rad = Math.PI / 180
  const km = (s: T) => 12742 * Math.asin(Math.sqrt(
    Math.sin(((s.lat - lat) * rad) / 2) ** 2 + Math.cos(lat * rad) * Math.cos(s.lat * rad) * Math.sin(((s.lon - lon) * rad) / 2) ** 2))
  return spots.map(spot => ({ spot, km: km(spot) })).sort((a, b) => a.km - b.km)[0]!
}

/** Days in a row with practice, counting back from today (or yesterday, so it is not lost at midnight). */
export function streak(days: string[], today: string): number {
  const done = new Set(days.map(d => Math.round(Date.parse(d) / 86400000)))
  let day = Math.round(Date.parse(today) / 86400000)
  if (!done.has(day)) day--
  let n = 0
  while (done.has(day - n)) n++
  return n
}
