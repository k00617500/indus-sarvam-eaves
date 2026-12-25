import { PHRASES } from '../content/phrases'
import { EMPTY, type Attempt, type Data } from './data'
import type { Lang } from './places'

/** An invented learner for the landing page preview, so every page has something to show. */
export function sampleData(now: number, theme: Data['theme']): Data {
  const lang: Lang = 'hi-IN', day = 86_400_000
  const attempts: Attempt[] = Array.from({ length: 60 }, (_, i) => {
    const p = PHRASES[(i * 5) % 30]!, correct = i % 4 !== 1
    return { id: p.id, lang, mode: i % 2 ? 'recognise' : 'produce', correct, assisted: false, scene: p.scene, at: now - Math.floor((59 - i) / 5) * day - i * 1000, was: 0.2 + ((i * 37) % 70) / 100 }
  })
  return {
    ...EMPTY, onboarded: true, theme, attempts,
    profile: { ...EMPTY.profile, name: 'Sample learner', target: lang, targets: [lang, 'es'], purposes: ['travel'], place: 'Worldwide' },
    skills: Object.fromEntries(PHRASES.slice(0, 30).map((p, i) => [`${lang}:${p.id}:${i % 2 ? 'recognise' : 'produce'}`, { p: 0.3 + ((i * 29) % 68) / 100, tries: 2, last: now, v: 1 }])),
  }
}
