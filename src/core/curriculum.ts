import { PACKS, PHRASES, type Phrase } from '../content/phrases'
import { homeCode } from '../content/episodes'
import { type Lang } from './places'
import type { Data } from './data'
import { dice } from './ladder'

export function curriculum(data: Data, lang: Lang, at?: number) {
  const attempts = data.attempts.filter(a => a.lang === lang)
  const wins = attempts.filter(a => a.correct && !a.assisted).length
  const level = at ?? Math.max(data.ladder[lang]?.level ?? 1, Math.min(50, 1 + Math.floor(wins / 8)))
  const round = Math.floor(wins / 4)
  const random = dice(level * 739391 + round * 613 + data.signs.length + lang.charCodeAt(0))
  const recent = new Map(attempts.slice(-16).map(a => [a.id, a]))
  const order = PHRASES.map(p => {
    const last = recent.get(p.id)
    const difficulty = Math.min(1, p.en.split(' ').length / 10)
    const score = Math.abs(difficulty - (.15 + level / 60)) + .45 * random() +
      (last ? last.correct && !last.assisted ? .75 : -.45 : 0)
    return { id:p.id, score }
  }).sort((a,b) => a.score - b.score).map(p => p.id)
  return { level, round, order, focus: order.slice(0, 6) }
}

export function meaningFor(data: Data, lang: Lang) {
  const home = homeCode(data.profile.native,lang,data.profile.also) as Lang
  return (p: Phrase) => home && home !== lang ? PACKS[home]?.[p.id]?.native ?? data.book[home + ':' + p.id]?.native ?? (home === 'tl' ? p.fil : p.en) : lang === 'en' ? p.fil : p.en
}
