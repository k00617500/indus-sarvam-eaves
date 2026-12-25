/** Progress analytics from the person's own answers. Nothing here leaves the device. */
import { dayKey, type Attempt } from './data'

/** Daily totals, oldest first, with empty days kept. */
export function lastDays(attempts: Attempt[], now: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - (n - 1 - i))
    const day = dayKey(d.getTime())
    const list = attempts.filter(a => dayKey(a.at) === day)
    return { day, total: list.length, right: list.filter(a => a.correct && !a.assisted).length }
  })
}

/** Confusion matrix of the estimate made before each unassisted answer against what happened. */
export function evaluate(attempts: Attempt[]) {
  const list = attempts.filter(a => !a.assisted && typeof a.was === 'number')
  let tp = 0, fp = 0, fn = 0, tn = 0, squared = 0
  for (const a of list) {
    const expected = a.was! >= 0.5
    if (expected && a.correct) tp++; else if (expected) fp++; else if (a.correct) fn++; else tn++
    squared += (a.was! - +a.correct) ** 2
  }
  const n = list.length
  const ratio = (x: number, y: number) => (y ? x / y : null)
  const precision = ratio(tp, tp + fp), recall = ratio(tp, tp + fn)
  return { n, tp, fp, fn, tn, precision, recall, accuracy: ratio(tp + tn, n), f1: ratio(2 * tp, 2 * tp + fp + fn), brier: ratio(squared, n) }
}

/** Which phrase gets taken for which. */
export function mixups(attempts: Attempt[], top = 5) {
  const seen = new Map<string, { key: string; asked: string; picked: string; times: number }>()
  for (const a of attempts) {
    if (!a.picked) continue
    const key = a.id + '>' + a.picked
    seen.set(key, { key, asked: a.id, picked: a.picked, times: (seen.get(key)?.times ?? 0) + 1 })
  }
  return [...seen.values()].sort((a, b) => b.times - a.times).slice(0, top)
}
