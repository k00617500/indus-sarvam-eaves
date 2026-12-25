/**
 * eaves cannot retrain Sarvam, so it learns on the device instead: it remembers
 * which answers you corrected and warns you the next time the same one comes up.
 */
export type Fixes = Record<string, Record<string, number>>

export const addFix = (fixes: Fixes, detected: string, actual: string): Fixes =>
  ({ ...fixes, [detected]: { ...fixes[detected], [actual]: (fixes[detected]?.[actual] ?? 0) + 1 } })

/** The language most often meant when eaves said `detected`, if it has been wrong before. */
export function usualFix(fixes: Fixes, detected: string): { code: string; times: number } | null {
  const best = Object.entries(fixes[detected] ?? {}).sort((a, b) => b[1] - a[1])[0]
  return best ? { code: best[0], times: best[1] } : null
}

/** The likeliest other answers: what you corrected this to before, then what your place and past clips point to. */
export function alternatives(fixes: Fixes, detected: string, ranked: readonly string[], n = 3): string[] {
  const past = Object.entries(fixes[detected] ?? {}).sort((a, b) => b[1] - a[1]).map(([code]) => code)
  return [...new Set([...past, ...ranked])].filter(code => code !== detected && !(code === 'en' && detected === 'en-IN')).slice(0, n)
}
