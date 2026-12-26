import { PACKS, PHRASES, SCENE_IDS } from '../content/phrases'
import { DRILLS, learnStep, reward, stateOf } from './coach'
import { dayKey, EMPTY, type Attempt, type Data, type Spot } from './data'
import { BKT, trace } from './learn'
import { dice } from './ladder'
import type { Lang } from './places'
import type { Post } from './posts'

const DAY = 86_400_000

/** One invented learner. Everything about them is made up, for showing Eaves. */
export interface Persona {
  pin: string; name: string; handle: string; about: string
  animal: string; gender: 'woman' | 'man'; hand: 'left' | 'right'
  /** The language they already speak, and its name. */
  from: Lang; speaks: string
  target: Lang; second: Lang
  purposes: string[]; level: 'beginner' | 'intermediate' | 'advanced'; minutes: number
  place: string; point: { lat: number; lon: number }
  /** Days of practice, how often they get it right, challenge level and points. */
  days: number; skill: number; climb: number; xp: number; week: number; streak: number
  spots: [string, Spot['icon']][]
  signs: string
  /** Their own posts: caption, phrase id and days ago. */
  posts: [string, string, number][]
  /** What they wrote in each public room. */
  lobby: string; help: string; practice: string; places: string
}

export const PERSONAS: Persona[] = [
  {
    pin: '1234', name: 'Aarav', handle: 'Aarav', about: 'From Pune, India. Learning English.', animal: 'panda', gender: 'man', hand: 'right',
    from: 'hi-IN', speaks: 'Hindi', target: 'en', second: 'ta-IN', purposes: ['work', 'education'], level: 'intermediate', minutes: 10,
    place: 'Pune, India', point: { lat: 18.52, lon: 73.86 }, days: 30, skill: .5, climb: 12, xp: 318, week: 164, streak: 21,
    spots: [['Office', 'work'], ['English class', 'study'], ['Chai corner', 'star']], signs: 'ABCDEFILOVWY',
    posts: [['Asked for directions in English without switching to Hindi. #smallwin', 'way0', 1], ['Ordered at a cafe today. #firsttry', 'food0', 4], ['Interview practice: greetings are smooth now. #work', 'greet0', 9]],
    lobby: 'Hi all, Aarav from Pune. I am practising English before an interview.', help: 'Is “Can you help me?” polite enough for a stranger?', practice: 'English small talk at 8 PM IST. Who is in?', places: 'The library cafe in Pune is quiet for practice.',
  },
  {
    pin: '1111', name: 'Bea', handle: 'BeaReyes', about: 'From Iloilo, Philippines. Learning English.', animal: 'koala', gender: 'woman', hand: 'right',
    from: 'tl', speaks: 'Filipino', target: 'en', second: 'ja', purposes: ['work', 'social'], level: 'intermediate', minutes: 15,
    place: 'Iloilo, Philippines', point: { lat: 10.7, lon: 122.56 }, days: 26, skill: .55, climb: 9, xp: 241, week: 131, streak: 12,
    spots: [['Home', 'home'], ['Call centre', 'work'], ['Esplanade', 'star']], signs: 'ABCHILORSU',
    posts: [['First call at work fully in English! #work', 'greet2', 1], ['Practised prices at the market. #market', 'market0', 5], ['Slow and clear is my new rule. #tip', 'greet5', 11]],
    lobby: 'Kumusta! Bea here from Iloilo, working on my English for calls.', help: 'How do I ask a caller to repeat without sounding rude?', practice: 'Mock phone call anyone? I can be the customer.', places: 'Iloilo Esplanade at sunset is great for talking practice.',
  },
  {
    pin: '2222', name: 'Oliver', handle: 'OliverH', about: 'From London, England. Learning Spanish.', animal: 'myna', gender: 'man', hand: 'left',
    from: 'en', speaks: 'English', target: 'es', second: 'fr', purposes: ['travel', 'culture'], level: 'beginner', minutes: 5,
    place: 'London, United Kingdom', point: { lat: 51.51, lon: -.13 }, days: 22, skill: .4, climb: 6, xp: 148, week: 88, streak: 8,
    spots: [['Flat', 'home'], ['Spanish evening class', 'study'], ['Tapas bar', 'star']], signs: 'ABCLOY',
    posts: [['Booked a table in Spanish. They understood me! #food', 'food3', 2], ['Seville in March, so directions it is. #travel', 'way1', 6], ['Numbers are still beating me. #honest', 'market0', 12]],
    lobby: 'Hello from London. Learning Spanish for a trip to Seville.', help: 'Formal or informal when asking a shopkeeper?', practice: 'Ordering food role play on Saturday?', places: 'The Sunday market near me has a stall where I practise.',
  },
  {
    pin: '3333', name: 'Camille', handle: 'Camille', about: 'From Lyon, France. Learning Hindi.', animal: 'koala', gender: 'woman', hand: 'right',
    from: 'fr', speaks: 'French', target: 'hi-IN', second: 'es', purposes: ['travel', 'culture'], level: 'beginner', minutes: 10,
    place: 'Lyon, France', point: { lat: 45.75, lon: 4.85 }, days: 28, skill: .45, climb: 8, xp: 205, week: 119, streak: 16,
    spots: [['Appartement', 'home'], ['Hindi class', 'study'], ['Indian grocer', 'star']], signs: 'ACDFGIKLV',
    posts: [['Read my first sign in Devanagari. #hindi', 'way0', 1], ['Greeted my neighbour in Hindi and got a huge smile. #culture', 'greet0', 3], ['Practising bargaining before Jaipur. #market', 'market2', 8]],
    lobby: 'Bonjour and namaste! Camille from Lyon, learning Hindi.', help: 'When do I say आप instead of तुम?', practice: 'Hindi greetings practice tomorrow morning, join in.', places: 'The spice shop on Rue Sébastien is lovely and they chat in Hindi.',
  },
  {
    pin: '4444', name: 'Lucas', handle: 'LucasSP', about: 'From São Paulo, Brazil. Learning Japanese.', animal: 'panda', gender: 'man', hand: 'right',
    from: 'pt', speaks: 'Portuguese', target: 'ja', second: 'en', purposes: ['relocation', 'culture'], level: 'beginner', minutes: 20,
    place: 'São Paulo, Brazil', point: { lat: -23.55, lon: -46.64 }, days: 18, skill: .35, climb: 5, xp: 112, week: 97, streak: 6,
    spots: [['Casa', 'home'], ['Japanese school', 'study'], ['Liberdade noodle shop', 'star']], signs: 'ABILUVY',
    posts: [['Said thank you at the noodle shop in Japanese. #liberdade', 'greet1', 1], ['Train station phrases, one more round. #relocation', 'way1', 4], ['Moving to Osaka next year. Starting now. #goal', 'stay0', 10]],
    lobby: 'Oi! Lucas from São Paulo, learning Japanese before a move.', help: 'Is すみません the right way to call a waiter?', practice: 'Looking for a Japanese study partner on weekends.', places: 'Liberdade is the best place in the city to hear Japanese.',
  },
]
export const personaOf = (pin: string) => PERSONAS.find(p => p.pin === pin)
/** The secret behind a demo handle. A demo account never sends it anywhere. */
export const demoSecret = (p: Persona) => ('de' + p.pin).repeat(8)

const said = (lang: Lang, id: string) => PACKS[lang]![id]!

/** About a month of practice, worked through the same models real answers go through. */
export function demoData(now: number, who: Persona = PERSONAS[0]!): Data {
  const lang = who.target, random = dice(Number(who.pin)), data: Data = structuredClone({
    ...EMPTY, onboarded: true,
    profile: { ...EMPTY.profile, name: who.name, handle: who.handle, animal: who.animal, gender: who.gender, account: demoSecret(who), native: who.speaks, target: lang, targets: [lang, who.second], purposes: who.purposes, level: who.level, minutes: who.minutes, place: who.place, hand: who.hand },
  })
  for (let ago = who.days - 1, i = 0; ago >= 0; ago--) {
    const day = dayKey(now - ago * DAY), busy = ago < who.streak || (ago > who.streak && random() > .3)
    if (!busy) continue
    const count = 5 + Math.floor(random() * 6)
    for (let n = 0; n < count; n++, i++) {
      const p = PHRASES[Math.floor(random() ** 1.6 * PHRASES.length)]!, mode = random() < .5 ? 'recognise' : 'produce', key = `${lang}:${p.id}:${mode}`, at = Math.min(now - 1000, now - ago * DAY - (count - n) * 40_000)
      const was = data.skills[key]?.p ?? BKT.start, correct = random() < who.skill + was * .45 + (who.days - ago) / 200, drill = DRILLS[Math.floor(random() * DRILLS.length)]!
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
  data.saved = ['greet0', 'way0', 'market0', 'food0', 'help0', 'greet1', 'ride0'].map((id, i) => ({ ...said(lang, id), meaning: said(who.from, id).native, lang, at: now - i * DAY }))
  data.history = ['greet0', 'market0', 'way0', 'food1', 'ride1', 'help2', 'way1', 'greet2'].map((id, i) => ({ lang, source: said(who.from, id).native, native: said(lang, id).native, roman: said(lang, id).roman, from: who.from, at: now - (i + 1) * 5_400_000 }))
  data.taught = [{ from: who.from, to: lang, source: said(who.from, 'way2').native, native: said(lang, 'way2').native, at: now - 3 * DAY }]
  data.heard = [...Array.from({ length: 8 }, () => ({ language: lang as string, probability: .92 })), { language: who.from as string, probability: .8 }, { language: who.second as string, probability: .7 }]
  data.words = { [lang]: Object.fromEntries(['greet0', 'way0', 'market0', 'food0'].map((id, i) => [said(lang, id).native.split(/\s+/)[0]!, 6 - i])) }
  data.fixes = { [who.second]: { [lang]: 2 } }
  data.spots = who.spots.map(([name, icon], i) => ({ name, icon, lat: who.point.lat + [.006, -.008, .012][i]!, lon: who.point.lon + [-.009, .007, .011][i]!, at: now - (20 - i * 8) * DAY }))
  data.visited = [{ place: 'market', lang, at: now - 4 * DAY }, { place: 'terminal', lang, at: now - DAY }]
  data.signs = [...who.signs, 'p:hello', 'p:self-thank-you']
  const climb = (level: number, xp: number) => ({ level, xp, stars: Object.fromEntries(Array.from({ length: level - 1 }, (_, i) => [String(i + 1), i % 3 === 2 ? 2 : 3])) })
  data.ladder = { [lang]: climb(who.climb, who.xp), [who.second]: climb(3, 31) }
  data.scenes[lang] = Object.fromEntries(SCENE_IDS.map(s => [s, data.scenes[lang]?.[s] ?? { a: 1, b: 1 }]))
  return data
}

/** Posts kept on this device, with pins near where they live. */
export const demoPosts = (now: number, who: Persona = PERSONAS[0]!): Post[] => who.posts.map(([caption, id, ago], i) => ({
  at: now - ago * DAY - 2 * 3_600_000, by: who.handle, caption, language: who.target === 'en' ? 'English' : ({ es: 'Spanish', 'hi-IN': 'Hindi', ja: 'Japanese' } as Record<string, string>)[who.target] ?? who.target,
  phrase: said(who.target, id).native, pin: { lat: who.point.lat + i * .004, lon: who.point.lon - i * .005 }, liked: i === 0,
  ...(i === 1 ? { replies: [{ at: now - DAY, text: 'Practise it once more tonight.' }] } : {}),
}))
