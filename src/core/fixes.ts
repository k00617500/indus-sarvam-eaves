/**
 * eaves cannot retrain Sarvam, so it learns on the device instead: it remembers
 * which answers you corrected and warns you the next time the same one comes up.
 */
export type Fixes = Record<string, Record<string, number>>

export const addFix = (fixes: Fixes, detected: string, actual: string): Fixes =>
  ({ ...fixes, [detected]: { ...fixes[detected], [actual]: (fixes[detected]?.[actual] ?? 0) + 1 } })

/** The language most often meant when eaves said `detected`, if it has been wrong before. */
export function usualFix(fixes: Fixes, detected: string): { code: string; times: number } | null {
  const best = Object.entries(fixes[detected] ?? {}).filter(([code]) => code !== detected).sort((a, b) => b[1] - a[1])[0]
  return best ? { code: best[0], times: best[1] } : null
}

/** The likeliest other answers: what you corrected this to before, then what your place and past clips point to. */
export function alternatives(fixes: Fixes, detected: string, ranked: readonly string[], n = 3): string[] {
  const past = Object.entries(fixes[detected] ?? {}).sort((a, b) => b[1] - a[1]).map(([code]) => code)
  return [...new Set([...past, ...ranked])].filter(code => code !== detected && !(code === 'en' && detected === 'en-IN')).slice(0, n)
}

/**
 * Moves the shares toward what the person said before. `fixes[a][b]` counts how often "a" turned out to be "b",
 * and `fixes[a][a]` how often it was right. Two unseen answers in favour of the detector keep one correction from flipping it.
 */
export function applyFixes<G extends { code: string; share: number }>(guesses: G[], fixes: Fixes): G[] {
  const out = new Map(guesses.map(g => [g.code, { ...g, share: 0 }]))
  for (const g of guesses) {
    const seen = fixes[g.code] ?? {}, total = Object.values(seen).reduce((a, b) => a + b, 2)
    for (const [code, n] of Object.entries({ ...seen, [g.code]: (seen[g.code] ?? 0) + 2 })) {
      const row = out.get(code) ?? { ...g, code, share: 0 }
      out.set(code, { ...row, share: row.share + g.share * n / total })
    }
  }
  return [...out.values()].sort((a, b) => b.share - a.share)
}
