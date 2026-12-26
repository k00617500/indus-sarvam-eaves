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

const alone = (a: Attempt) => !a.assisted
const share = (list: Attempt[]) => ({ n: list.length, right: list.filter(a => a.correct).length, rate: list.length ? list.filter(a => a.correct).length / list.length : null })

/** Weeks of practice as columns of seven days, ending today. Days after today are null. */
export function calendar(attempts: Attempt[], now: number, weeks = 16) {
  const totals = new Map<string, number>()
  for (const a of attempts) totals.set(dayKey(a.at), (totals.get(dayKey(a.at)) ?? 0) + 1)
  const today = new Date(now), first = new Date(now)
  first.setDate(first.getDate() - ((today.getDay() + 6) % 7) - (weeks - 1) * 7)
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const day = new Date(first); day.setDate(first.getDate() + w * 7 + d)
    return day.getTime() > now && dayKey(day.getTime()) !== dayKey(now) ? null : { day: dayKey(day.getTime()), total: totals.get(dayKey(day.getTime())) ?? 0 }
  }))
}

/** Share right over the last `span` unaided answers, after each answer. */
export function curve(attempts: Attempt[], span = 10) {
  const list = attempts.filter(alone)
  return list.slice(span - 1).map((_, i) => share(list.slice(i, i + span)).rate!).slice(-60)
}

const HOUR = 3_600_000
/** How recall holds up as the gap since the same phrase was last practiced grows. */
export function forgetting(attempts: Attempt[]) {
  const steps: [string, number][] = [['Same hour', HOUR], ['Same day', 24 * HOUR], ['1 to 3 days', 72 * HOUR], ['4 to 7 days', 168 * HOUR], ['Over a week', Infinity]]
  const last = new Map<string, number>(), groups = steps.map(() => [] as Attempt[])
  for (const a of [...attempts].sort((x, y) => x.at - y.at)) {
    const before = last.get(a.id)
    last.set(a.id, a.at)
    if (before !== undefined && alone(a)) groups[steps.findIndex(s => a.at - before < s[1])]!.push(a)
  }
  return steps.map(([label], i) => ({ label, ...share(groups[i]!) }))
}

/** When the estimate said 20 to 40%, how often was it right? Close pairs mean the estimate can be trusted. */
export function calibration(attempts: Attempt[]) {
  const list = attempts.filter(a => alone(a) && typeof a.was === 'number')
  return Array.from({ length: 5 }, (_, i) => {
    const group = list.filter(a => Math.min(4, Math.floor(a.was! * 5)) === i)
    return { label: `${i * 20} to ${i * 20 + 20}%`, expected: group.length ? group.reduce((n, a) => n + a.was!, 0) / group.length : null, ...share(group) }
  })
}

export function dayParts(attempts: Attempt[]) {
  const parts: [string, number, number][] = [['Morning', 5, 12], ['Afternoon', 12, 17], ['Evening', 17, 22], ['Night', 22, 29]]
  return parts.map(([label, from, to]) => ({ label, ...share(attempts.filter(a => { const h = (new Date(a.at).getHours() + 19) % 24 + 5; return alone(a) && h >= from && h < to })) }))
}

/** Phrases missed most, with at least two unaided tries. */
export function hardest(attempts: Attempt[], top = 5) {
  const groups = new Map<string, Attempt[]>()
  for (const a of attempts.filter(alone)) groups.set(a.id, [...(groups.get(a.id) ?? []), a])
  return [...groups].map(([id, list]) => ({ id, ...share(list) })).filter(x => x.n > 1 && x.right < x.n).sort((a, b) => a.rate! - b.rate! || b.n - a.n).slice(0, top)
}

/** Right answers still needed before every tried skill counts as solid, and days at the pace of the last two weeks. */
export function forecast(estimates: number[], solid: number, step: (p: number) => number, attempts: Attempt[], now: number) {
  let answers = 0
  for (const start of estimates) for (let p = start, i = 0; p < solid && i < 50; i++) { p = step(p); answers++ }
  const recent = attempts.filter(a => now - a.at < 14 * 24 * HOUR && a.correct && alone(a)).length
  return { answers, perDay: recent / 14, days: recent ? Math.ceil(answers / (recent / 14)) : null }
}
