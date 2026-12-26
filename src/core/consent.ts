/** The words a person says to allow a copy of their voice. The same recording is the only sample used, so nobody can agree for somebody else. */
export const CONSENT = 'I am the owner of this voice, and I agree that Eaves may make an AI copy of it. I will use it to hear my own translations, and I can delete it whenever I want.'

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)
/** How much of the sentence was really said, in order: the longest common run of words over the length of the sentence. */
export function agreement(said: string, wanted = CONSENT) {
  const a = words(wanted), b = words(said)
  let row = new Array<number>(b.length + 1).fill(0)
  for (const x of a) { const next = [0]; b.forEach((y, j) => next.push(x === y ? row[j]! + 1 : Math.max(row[j + 1]!, next[j]!))); row = next }
  return row[b.length]! / a.length
}
/** Most of the sentence, and the two parts that carry the meaning. */
export const agreed = (said: string) => agreement(said) >= .7 && /\b(agree|consent|allow)\b/i.test(said) && /\bvoice\b/i.test(said)
