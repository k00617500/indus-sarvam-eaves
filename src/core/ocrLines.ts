export interface Line { text: string; confidence: number; /** Left, top, right, bottom as shares of the picture. */ box: number[] }

/** The Arabic reader gives letters from left to right as they look. This puts them in reading order and keeps numbers and Latin words as they are. */
export const readingOrder = (text: string) => /[\u0590-\u08FF]/.test(text) ? [...text].reverse().join('').replace(/[0-9A-Za-z\u0660-\u0669\u06F0-\u06F9]+(?:[.,:/-][0-9A-Za-z\u0660-\u0669\u06F0-\u06F9]+)*/g, m => [...m].reverse().join('')) : text

/** Joins pieces that stand side by side in one row, such as "Open" and "10:00". */
export function joinRows(lines: Line[], aspect: number): Line[] {
  const out: Line[] = []
  for (const l of [...lines].sort((a, b) => a.box[0]! - b.box[0]!)) {
    const [x0, y0, x1, y1] = l.box as [number, number, number, number], h = y1 - y0
    const near = out.find(o => { const [, top, right, bottom] = o.box as [number, number, number, number], H = bottom - top, shared = Math.min(bottom, y1) - Math.max(top, y0)
      return shared > .5 * Math.min(h, H) && Math.max(h, H) < 1.8 * Math.min(h, H) && Math.abs(x0 - right) * aspect < Math.min(h, H) * .8 })
    if (!near) { out.push({ ...l, box: [x0, y0, x1, y1] }); continue }
    const rtl = /[\u0590-\u08FF]/.test(near.text + l.text)
    near.text = rtl ? l.text + ' ' + near.text : near.text + ' ' + l.text
    near.confidence = Math.min(near.confidence, l.confidence)
    near.box = [Math.min(near.box[0]!, x0), Math.min(near.box[1]!, y0), Math.max(near.box[2]!, x1), Math.max(near.box[3]!, y1)]
  }
  return out.sort((a, b) => a.box[1]! - b.box[1]! || a.box[0]! - b.box[0]!)
}
