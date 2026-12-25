import { useTheme } from '../design/theme'
import { useEffect, useRef } from 'react'
import { eachLand, project } from './geo'
import { useReducedMotion } from './useReducedMotion'

/** A dotted globe turning slowly. Decorative. */
export function Globe({ size }: { size: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const colors = useTheme()
  const rotation = useRef(-95)
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = canvas.height = size * ratio
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const c = size / 2, r = size * 0.452
    let frame = 0, last = 0, visible = true
    const draw = (turn: number) => {
      g.clearRect(0, 0, size, size)
      rotation.current = turn
      const night = colors.bg === '#000000'
      const air = g.createRadialGradient(c, c, 0, c, c, c)
      air.addColorStop(0, night ? '#050812' : '#FFFFFF')
      air.addColorStop(.78, night ? '#040710' : '#ECFFFC')
      air.addColorStop(.899, night ? '#0C2526' : '#C6F8EB')
      air.addColorStop(.904, night ? '#69F9BB' : '#20AA89')
      air.addColorStop(.912, night ? '#36CA8680' : '#42D9BF55')
      air.addColorStop(.96, night ? '#42C9DF30' : '#649FF924')
      air.addColorStop(1, 'transparent')
      g.fillStyle = air
      g.fillRect(0,0,size,size)
      eachLand((lon, lat) => {
        const p = project(lon, lat, turn, r * 0.992)
        if (p.z <= 0) return
        g.fillStyle = night ? '#DEFFF2' : '#174960'
        const d = size / 336 * (0.52 + p.z * 0.64)
        g.beginPath(); g.arc(c + p.x, c + p.y, d, 0, Math.PI * 2); g.fill()
      })

    }
    // Drag to spin it by hand; it keeps a little momentum, then drifts on.
    let angle = rotation.current, speed = 0, held: number | null = null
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
    draw(angle); if (!reduced) frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame); seen.disconnect()
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up)
    }
  }, [size, reduced, colors])
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size, display: 'block', cursor: 'grab', touchAction: 'pan-y' }} />
}
