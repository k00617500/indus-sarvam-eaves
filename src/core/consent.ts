/** The words a person says to allow a copy of their voice. The same recording is the only sample used. */
export const CONSENT = 'I am the owner of this voice, and I agree that Eaves may make an AI copy of it for my own translations.'

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)
/** The longest run of words both share, in order. */
function shared(a: string[], b: string[]) {
  let row = new Array<number>(b.length + 1).fill(0)
  for (const x of a) { const next = [0]; b.forEach((y, j) => next.push(x === y ? row[j]! + 1 : Math.max(row[j + 1]!, next[j]!))); row = next }
  return row[b.length]!
}
const REFUSES = /\b(not|never|no|none|nobody|cannot|unable|refuse[ds]?|disagree|without|back|dont|cant|wont|didnt|doesnt|isnt|\w+n['\u2019]t)\b/i
/** Longest recording that may count as permission: about the time the sentence takes, so other speech cannot be joined to it. */
export const CONSENT_SECONDS = 15
/** Both promises word for word, nearly the whole sentence, nothing after it, and no word that turns it around. */
export function agreed(said: string) {
  const a = words(CONSENT), b = words(said.replace(/\bI['\u2019]m\b/gi, 'I am')), text = b.join(' ')
  if (REFUSES.test(said) || !text.startsWith('i am the owner of this voice') || !/\bi agree that\b/.test(text)) return false
  if (!/\bmy own translations?$/.test(text)) return false
  return shared(a, b) / a.length >= .8 && b.length <= a.length + 2
}
