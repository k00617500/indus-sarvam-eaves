import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { canPaint, paintHands, whenReady } from '../platform/handPaint'
import { FlatHands, type HandsProps } from './FlatHands'

/** Hands in soft 3D. When painting takes too long on a device, the picture gets a little less sharp so the movement stays smooth. */
export function Hands(props: HandsProps) {
  const { hands, width, height, label } = props
  const canvas = useRef<HTMLCanvasElement>(null), pace = useRef({ sharp: Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1), last: 0, slow: 0 })
  const [ready, setReady] = useState(false), able = canPaint()
  useEffect(() => whenReady(() => setReady(true)), [])
  useLayoutEffect(() => {
    if (!able || !ready || !canvas.current) return
    const p = pace.current, now = performance.now(), gap = now - p.last
    p.last = now
    // Gaps over a quarter of a second are pauses, not slow frames.
    p.slow = gap > 34 && gap < 250 ? p.slow + 1 : Math.max(0, p.slow - 1)
    if (p.slow > 8 && p.sharp > .75) { p.sharp = Math.max(.75, p.sharp * .75); p.slow = 0 }
    paintHands(canvas.current, hands, width, height, p.sharp)
  }, [able, ready, hands, width, height])
  if (!able) return <FlatHands {...props} />
  return <canvas ref={canvas} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} style={{ width, height, display: 'block' }} />
}
