import { WORLD } from './world'
import { sameCode } from './identify'
import { LANGUAGES } from './places'

/** What the assistant can do. The same list is enforced on the server. */
export interface Step { action: string; value: string }
export const PAGES: Record<string, [path: string, name: string]> = {
  home: ['/app', 'Home'], listen: ['/app/listen', 'Listen'], scan: ['/app/scan', 'Scan'], translate: ['/app/translate', 'Translate'], learn: ['/app/learn', 'Practice'], phrasebook: ['/app/phrasebook', 'Phrasebook'],
  signs: ['/app/signs', 'Signs'], progress: ['/app/progress', 'Progress'], algorithms: ['/app/algorithms', 'Algorithms'], maps: ['/app/maps', 'Map'], guide: ['/app/guide', 'New to this place'], explore: ['/app/explore', 'Places and languages'], community: ['/app/community', 'Feed'],
  challenges: ['/app/challenges', 'Challenges'], friends: ['/app/friends', 'Friends'], leaderboard: ['/app/leaderboard', 'Leaderboard'], journal: ['/app/journal', 'On this device'], profile: ['/app/settings', 'Profile'], voice: ['/app/voice', 'Your voice'], privacy: ['/privacy', 'Help and privacy'],
}
const SCENES = ['greet', 'way', 'ride', 'market', 'food', 'stay', 'follow', 'help']
const names = Object.entries(LANGUAGES).map(([code, name]) => [name.toLowerCase().replace(/\s*\(.*\)/, ''), code] as const)
/** "Tamil" or "Bisaya" to a code. */
export function codeOf(name: string): string {
  const n = name.toLowerCase().trim()
  const nick: Record<string, string> = { tagalog: 'tl', filipino: 'tl', bisaya: 'ceb', ilonggo: 'hil', chinese: 'zh', mandarin: 'zh' }
  return nick[n] ?? names.find(([x]) => x === n)?.[1] ?? sameCode(WORLD.find(l => l.name.toLowerCase() === n)?.iso ?? '')
}
const scene = (t: string) => (/market|bargain|price|shop/.test(t) ? 'market' : /food|meal|eat|restaurant|order/.test(t) ? 'food' : /bus|auto|taxi|ride|train/.test(t) ? 'ride' : /direction|way|lost/.test(t) ? 'way' : /emergency|help|doctor|police/.test(t) ? 'help' : /room|rent|landlord|hotel/.test(t) ? 'stay' : /greet|hello|introduc/.test(t) ? 'greet' : '')

/** Clear requests are understood on this device, so they work offline and cost nothing. Anything else goes to Sarvam. */
export function understand(text: string): (Step & { reply: string }) | undefined {
  const raw = text.trim(), t = raw.toLowerCase().replace(/[?!.]+$/, '')
  const say = (reply: string, action: string, value = '') => ({ reply, action, value })
  const tr = /^(?:translate|how (?:do|would) (?:you|i) say|say)\s+["“']?(.+?)["”']?\s+(?:in|into|to)\s+([\p{L} ]+)$/iu.exec(raw.replace(/[?!.]+$/, ''))
  if (tr) { const code = codeOf(tr[2]!); if (code) return say(`Here it is in ${tr[2]!.trim()}.`, 'translate', `${code}|${tr[1]}`) }
  const learn = /^(?:i want to learn|teach me|switch to|learn)\s+([\p{L} ]+)$/iu.exec(t)
  if (learn) { const code = codeOf(learn[1]!); if (code && Object.hasOwn(LANGUAGES, code)) return say(`You are now learning ${learn[1]!.trim().replace(/^./, l => l.toUpperCase())}.`, 'learn', code) }
  if (/\b(challenge|next level|play a level|quiz me|test me)\b/.test(t) && t.length < 60) return say('Starting your next level. Good luck.', 'challenge')
  const where = /^(?:where is|find|show me|take me to|show)\s+(.+?)(?: on the map)?$/.exec(t)
  if (where && /on the map|where is/.test(t)) return say('Looking for it on the map.', 'find', where[1]!)
  const s = scene(t)
  if (s && /phrase|words|what (?:can|do) i say|useful/.test(t)) return say('These are worth knowing.', 'phrases', s)
  if (s && /practi[cs]e|train/.test(t)) return say('Let’s practice.', 'practice', s)
  if (/^(open|go to|show|take me to)\b/.test(t) || t.split(' ').length <= 2) {
    const found = Object.entries(PAGES).find(([k, [, n]]) => new RegExp(`\\b(${k}|${n.toLowerCase()})\\b`).test(t)) ?? (/camera|photo|sign\b|menu/.test(t) ? ['scan', PAGES.scan!] as const : /record|microphone/.test(t) ? ['listen', PAGES.listen!] as const : undefined)
    if (found) return say(`Opening ${found[1][1]}.`, 'open', found[0])
  }
}
/** The server's answer is checked again here before anything runs. */
export function safeStep(s: Step): Step {
  const v = s.value.trim(), split = v.indexOf('|'), code = sameCode(v.slice(0, split < 0 ? undefined : split))
  const ok = s.action === 'open' ? Object.hasOwn(PAGES, v) : s.action === 'translate' || s.action === 'speak' ? split > 0 && /^[a-z]{2,3}(-IN)?$/.test(code) && v.length > split + 1 : s.action === 'practice' || s.action === 'phrases' ? SCENES.includes(v) : s.action === 'learn' ? Object.hasOwn(LANGUAGES, code) : s.action === 'find' ? v.length > 1 && v.length < 200 : s.action === 'challenge'
  return !ok ? { action: 'none', value: '' } : split > 0 ? { action: s.action, value: code + v.slice(split) } : s.action === 'learn' ? { action: 'learn', value: code } : { action: s.action, value: v }
}
