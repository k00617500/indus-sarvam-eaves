import { useEffect, useRef } from 'react'
import { useIsDark } from '../design/theme'
import { eachLand, project } from './geo'
import { useReducedMotion } from './useReducedMotion'

/** A dotted globe inside a green rim of light, turning slowly. Decorative. */
export function Globe({ size }: { size: number }) {
  const night = useIsDark()
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = canvas.height = size * ratio
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const c = size / 2, r = size * 0.41
    let frame = 0, last = 0, visible = true
    const draw = (turn: number) => {
      g.clearRect(0, 0, size, size)
      g.fillStyle = night ? '#0C0C0B' : '#F6F6F4'; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill()
      g.strokeStyle = night ? 'rgba(255,255,255,0.14)' : 'rgba(18,18,17,0.12)'; g.lineWidth = 1; g.beginPath(); g.arc(c, c, r * 1.08, 0, 7); g.stroke()
      // One warm arc, the colour of the mosaic.
      g.strokeStyle = '#E8650F'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(c, c, r * 1.08, 2.1, 3.5); g.stroke()
      eachLand((lon, lat) => {
        const p = project(lon, lat, turn, r * 0.94)
        if (p.z < 0) return
        g.fillStyle = `rgba(${night ? '242,242,239' : '18,18,17'},${0.15 + p.z * 0.75})`
        const d = Math.max(0.8, size / 330) * (0.6 + p.z * 0.6)
        g.fillRect(c + p.x - d / 2, c + p.y - d / 2, d, d)
      })
    }
    // Drag to spin it by hand; it keeps a little momentum, then drifts on.
    let angle = -95, speed = 0, held: number | null = null
    const down = (e: PointerEvent) => { held = e.clientX; speed = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing' }
    const move = (e: PointerEvent) => {
      if (held === null) return
      speed = (e.clientX - held) * 0.45; held = e.clientX; angle += speed
      if (reduced) draw(angle)
    }
    const up = () => { held = null; canvas.style.cursor = 'grab' }
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
    const tick = (now: number) => {
      if (visible && now - last > 33) {
        if (held === null) { speed *= 0.93; angle += speed + Math.min(0.1, (now - last) / 1000) * 7 }
        last = now; draw(angle)
      }
      frame = requestAnimationFrame(tick)
    }
    // Rest when scrolled out of sight.
    const seen = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting })
    seen.observe(canvas)
    if (reduced) draw(-95); else frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame); seen.disconnect()
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up)
    }
  }, [size, reduced, night])
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size, display: 'block', cursor: 'grab', touchAction: 'pan-y' }} />
}
