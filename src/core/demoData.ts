import { PACKS, PHRASES, SCENE_IDS } from '../content/phrases'
import { DRILLS, learnStep, reward, stateOf } from './coach'
import { dayKey, EMPTY, type Attempt, type Data } from './data'
import { BKT, trace } from './learn'
import { dice } from './ladder'
import type { Post } from './posts'

export const DEMO_PIN = '1234'
/** The secret behind the demo handle. The demo never sends it anywhere. */
export const DEMO_SECRET = 'de'.repeat(24)
const DAY = 86_400_000, lang = 'hi-IN'

/** A month of practice by an invented learner, worked through the same models real answers go through. */
export function demoData(now: number): Data {
  const random = dice(2025), data: Data = {
    ...EMPTY, onboarded: true,
    profile: { ...EMPTY.profile, name: 'Demo learner', handle: 'DemoLearner', animal: 'panda', account: DEMO_SECRET, native: 'English', target: lang, targets: [lang, 'ta-IN', 'tl'], purposes: ['travel', 'daily'], minutes: 10, hand: 'right' },
  }
  for (let ago = 29, i = 0; ago >= 0; ago--) {
    const day = dayKey(now - ago * DAY), busy = ago < 9 || random() > .25
    if (!busy) continue
    const count = 5 + Math.floor(random() * 6)
    for (let n = 0; n < count; n++, i++) {
      const p = PHRASES[Math.floor(random() ** 1.6 * PHRASES.length)]!, mode = random() < .5 ? 'recognise' : 'produce', key = `${lang}:${p.id}:${mode}`, at = Math.min(now - 1000, now - ago * DAY - (count - n) * 40_000)
      const was = data.skills[key]?.p ?? BKT.start, correct = random() < .45 + was * .5 + (29 - ago) / 200, drill = DRILLS[Math.floor(random() * DRILLS.length)]!
      const inScene = () => { const last = data.attempts.filter(a => a.scene === p.scene).slice(-5); return stateOf(was, last.map(a => a.correct)) }
      const before = inScene()
      data.skills[key] = { p: trace(was, correct), tries: (data.skills[key]?.tries ?? 0) + 1, last: at, v: BKT.version }
      const attempt: Attempt = { id: p.id, lang, mode, correct, assisted: false, scene: p.scene, at, was, drill }
      if (!correct && i % 3 === 0) attempt.picked = PHRASES[(PHRASES.indexOf(p) + 1) % PHRASES.length]!.id
      data.attempts.push(attempt)
      const beta = data.scenes[lang]?.[p.scene] ?? { a: 1, b: 1 }
      data.scenes[lang] = { ...data.scenes[lang], [p.scene]: { a: beta.a + +correct, b: beta.b + +!correct } }
      data.coach = learnStep(data.coach, before, drill, reward({ correct, assisted: false, was, drill, gapHours: 24 }), inScene())
    }
    data.days[day] = { xp: 20 * (1 + Math.floor(random() * 3)), done: ['practice'], ...(ago % 3 === 1 ? { best: 40 + Math.floor(random() * 50) } : {}), caught: ago % 2 === 0 }
  }
  const said = (id: string) => PACKS[lang]![id]!
  data.saved = ['greet0', 'way0', 'market0', 'food0', 'help0'].flatMap((id, i) => { const p = PHRASES.find(x => x.id === id), s = said(id); return p && s ? [{ ...s, meaning: p.en, lang, at: now - i * DAY }] : [] })
  data.history = ([['greet0', 'en'], ['market0', 'en'], ['way0', 'en'], ['food1', 'en'], ['ride1', 'en'], ['help2', 'en']] as const).flatMap(([id, from], i) => { const p = PHRASES.find(x => x.id === id), s = said(id); return p && s ? [{ lang, source: p.en, native: s.native, roman: s.roman, from, at: now - (i + 1) * 5_400_000 }] : [] })
  data.taught = [{ from: 'en', to: lang, source: 'auto stand', native: 'ऑटो स्टैंड', at: now - 3 * DAY }]
  data.heard = [...Array.from({ length: 8 }, () => ({ language: 'hi-IN', probability: .92 })), { language: 'ta-IN', probability: .8 }, { language: 'en', probability: .7 }]
  data.words = { 'hi-IN': { नमस्ते: 6, कितना: 4, कहाँ: 3, पानी: 2 } }
  data.fixes = { 'mr-IN': { 'hi-IN': 2 } }
  data.spots = [{ name: 'Guesthouse', icon: 'home', lat: 26.9196, lon: 75.7873, at: now - 20 * DAY }, { name: 'Language class', icon: 'study', lat: 26.9124, lon: 75.8243, at: now - 12 * DAY }, { name: 'Tea stall', icon: 'star', lat: 26.9239, lon: 75.8267, at: now - 2 * DAY }]
  data.visited = [{ place: 'market', lang, at: now - 4 * DAY }, { place: 'terminal', lang, at: now - DAY }]
  data.signs = [...'ABCDEFILOVY', 'p:hello', 'p:self-thank-you']
  data.ladder = { [lang]: { level: 9, xp: 186, stars: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [String(i + 1), i % 3 === 2 ? 2 : 3])) }, 'ta-IN': { level: 3, xp: 31, stars: { '1': 3, '2': 2 } } }
  data.scenes[lang] = Object.fromEntries(SCENE_IDS.map(s => [s, data.scenes[lang]?.[s] ?? { a: 1, b: 1 }]))
  return data
}

export const demoPosts = (now: number): Post[] => [
  { at: now - 2 * 3_600_000, by: 'DemoLearner', caption: 'Ordered tea in Hindi and it worked. #firsttry', language: 'Hindi', phrase: PACKS[lang]!['food0']?.native ?? '', pin: { lat: 26.92, lon: 75.83 }, liked: true },
  { at: now - 2 * DAY, by: 'DemoLearner', caption: 'Asking the way to the old city. #directions', language: 'Hindi', phrase: PACKS[lang]!['way0']?.native ?? '', pin: { lat: 26.93, lon: 75.82 }, replies: [{ at: now - DAY, text: 'Practise it once more tonight.' }] },
]
