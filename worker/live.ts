/** Who has Eaves open right now, kept in this server instance's memory only. A random tab id, nothing about the person. */
const SEEN = new Map<string, number>()
export const AWAY = 100_000, MOST = 5000
export function here(id: string, now = Date.now()) {
  for (const [k, at] of SEEN) if (now - at > AWAY) SEEN.delete(k)
  if (/^[a-z0-9]{12,40}$/.test(id) && (SEEN.has(id) || SEEN.size < MOST)) SEEN.set(id, now)
  return Math.max(1, SEEN.size)
}
