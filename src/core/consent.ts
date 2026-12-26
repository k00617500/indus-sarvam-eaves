/** The words a person says to allow a copy of their voice. The same recording is the only sample used. */
export const CONSENT = 'I am the owner of this voice, and I agree that Eaves may make an AI copy of it. I will use it to hear my own translations, and I can delete it whenever I want.'

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)
/** The longest run of words both share, in order. */
function shared(a: string[], b: string[]) {
  let row = new Array<number>(b.length + 1).fill(0)
  for (const x of a) { const next = [0]; b.forEach((y, j) => next.push(x === y ? row[j]! + 1 : Math.max(row[j + 1]!, next[j]!))); row = next }
  return row[b.length]!
}
const REFUSES = /\b(not|never|no|none|nobody|cannot|refuse|disagree|without|\w+n['’]?t)\b/i
/** Longest recording that may count as permission: about the time the sentence takes, so other speech cannot be joined to it. */
export const CONSENT_SECONDS = 15
/** Nearly the whole sentence, nearly nothing else, and no word that turns it around. */
export function agreed(said: string) {
  const a = words(CONSENT), b = words(said)
  if (!b.length || REFUSES.test(said.replace(/\bwant\b/gi, '')) || !/\b(agree|consent|allow)\b/i.test(said) || !/\bowner\b/i.test(said) || !/\bvoice\b/i.test(said)) return false
  const same = shared(a, b)
  return same / a.length >= .8 && same / b.length >= .8
}
