import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'

const TONES = ['#FDE4C8', '#FCD3A8', '#FBC189', '#F8AE66', '#F59B4A', '#F0862E', '#E8650F', '#C9540C']
const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) }

/** A field of warm pixels that drifts like light on water, and brightens under the pointer. */
export function Mosaic({ height = 220, radius = 32 }: { height?: number; radius?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, g = canvas.getContext('2d')!
    const cell = 14
    let frame = 0, last = 0, visible = true, width = 0, pointer: [number, number] | null = null
    const draw = (t: number) => {
      for (let y = 0; y * cell < height; y++) for (let x = 0; x * cell < width; x++) {
        const cloud = Math.sin(x * 0.19 + t * 0.5) + Math.sin(y * 0.31 - t * 0.35) + Math.sin((x + y) * 0.11 + t * 0.2)
        const near = pointer ? Math.max(0, 1 - Math.hypot(x * cell - pointer[0], y * cell - pointer[1]) / 90) : 0
        const n = hash(x, y)
        const tone = Math.max(0, Math.min(7, Math.round(3.2 + cloud * 1.15 + (n - 0.5) * 2.4 - near * 3.5)))
        g.fillStyle = TONES[tone]!
        g.fillRect(x * cell, y * cell, cell, cell)
        // Some squares are ruled with fine lines, which gives the surface its grain.
        if (n > 0.72) { g.fillStyle = 'rgba(255,255,255,0.28)'; for (let k = 2; k < cell; k += 4) g.fillRect(x * cell, y * cell + k, cell, 1) }
      }
    }
    const fit = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      width = canvas.clientWidth
      canvas.width = width * ratio; canvas.height = height * ratio
      g.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw(0)
    }
    const resize = new ResizeObserver(fit)
    resize.observe(canvas)
    const seen = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting })
    seen.observe(canvas)
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); pointer = [e.clientX - r.left, e.clientY - r.top] }
    const leave = () => { pointer = null }
    canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave)
    const tick = (now: number) => {
      if (visible && now - last > 90) { last = now; draw(now / 1000) }
      frame = requestAnimationFrame(tick)
    }
    if (!reduced) frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); resize.disconnect(); seen.disconnect(); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave) }
  }, [height, reduced])
  return <canvas ref={ref} aria-hidden style={{ width: '100%', height, display: 'block', borderRadius: radius }} />
}
