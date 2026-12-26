import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { canPaint, paintHands, whenReady } from '../platform/handPaint'
import { FlatHands, type HandsProps } from './FlatHands'

/** Hands in soft 3D. When painting takes too long on a device, the picture gets a little less sharp so the movement stays smooth. */
export function Hands(props: HandsProps) {
  const { hands, width, height, label } = props
  const canvas = useRef<HTMLCanvasElement>(null), pace = useRef({ sharp: Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1), last: 0, slow: 0 })
  /** Grows each time this canvas gets its turn, at the start and after the graphics card dropped the picture. */
  const [turn, setTurn] = useState(0), [wait, setWait] = useState(0), able = canPaint()
  useEffect(() => whenReady(() => setTurn(n => n + 1)), [wait])
  useLayoutEffect(() => {
    if (!able || !turn || !canvas.current) return
    const p = pace.current, now = performance.now(), gap = now - p.last
    p.last = now
    // Longer gaps are pauses, not slow frames.
    p.slow = gap > 34 && gap < 600 ? p.slow + 1 : Math.max(0, p.slow - 1)
    if (p.slow > 8 && p.sharp > .75) { p.sharp = Math.max(.75, p.sharp * .75); p.slow = 0 }
    if (!paintHands(canvas.current, hands, width, height, p.sharp)) setWait(n => n + 1)
  }, [able, turn, hands, width, height])
  if (!able) return <FlatHands {...props} />
  return <canvas ref={canvas} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} style={{ width, height, display: 'block' }} />
}
