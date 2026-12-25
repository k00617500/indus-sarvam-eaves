import { useEffect, useRef } from 'react'
import { eachLand, project } from './geo'
import { useReducedMotion } from './useReducedMotion'

/** A dotted globe inside a green rim of light, turning slowly. Decorative. */
export function Globe({ size }: { size: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = canvas.height = size * ratio
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const c = size / 2, r = size * 0.4
    let frame = 0, last = 0, visible = true
    const draw = (turn: number) => {
      g.clearRect(0, 0, size, size)
      const halo = g.createRadialGradient(c - r * 0.25, c, r * 0.75, c, c, r * 1.18)
      halo.addColorStop(0, 'rgba(8,8,11,0)'); halo.addColorStop(0.62, 'rgba(64,190,90,0.32)'); halo.addColorStop(0.74, 'rgba(90,200,230,0.22)'); halo.addColorStop(1, 'rgba(8,8,11,0)')
      g.fillStyle = halo; g.fillRect(0, 0, size, size)
      g.fillStyle = '#05060A'; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill()
      const rim = g.createLinearGradient(c - r, c + r, c + r, c - r)
      rim.addColorStop(0, '#BFF7FF'); rim.addColorStop(0.3, '#3DBE5A'); rim.addColorStop(0.7, 'rgba(61,190,90,0.15)'); rim.addColorStop(1, '#FF9A4D')
      g.strokeStyle = rim; g.lineWidth = 2; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke()
      eachLand((lon, lat) => {
        const p = project(lon, lat, turn, r * 0.94)
        if (p.z < 0) return
        g.fillStyle = `rgba(235,245,240,${0.15 + p.z * 0.75})`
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
  }, [size, reduced])
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size, display: 'block', cursor: 'grab', touchAction: 'pan-y' }} />
}
