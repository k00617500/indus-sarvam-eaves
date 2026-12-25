import { useTheme } from '../design/theme'
import { useEffect, useRef } from 'react'
import { CITIES, eachLand, project } from './geo'

const HELLO: Record<string, string> = {
  Vancouver: 'Hello · English', 'Mexico City': 'Hola · Spanish', 'São Paulo': 'Olá · Portuguese', Accra: 'Maakye · Twi', Paris: 'Bonjour · French', Nairobi: 'Habari · Swahili',
  Dubai: 'مرحبا · Arabic', Singapore: '你好 · Mandarin', Tokyo: 'こんにちは · Japanese', Manila: 'Kumusta · Filipino', Sydney: 'G’day · English', Delhi: 'नमस्ते · Hindi', Chennai: 'வணக்கம் · Tamil',
}
const PLACES: [string, number, number][] = [...CITIES, ['Delhi', 77.21, 28.61], ['Chennai', 80.27, 13.08]]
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
    let frame = 0, last = 0, visible = true, over = '', picked = ''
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
      for (const [city, lon, lat] of PLACES) {
        const p = project(lon, lat, turn, r * 0.992)
        if (p.z <= 0.15) continue
        const hot = city === over, open = city === picked
        g.fillStyle = night ? '#DFFA56' : '#482DAA'
        g.beginPath(); g.arc(c + p.x, c + p.y, size / 336 * (hot || open ? 5 : 3), 0, Math.PI * 2); g.fill()
        if (!hot && !open) continue
        const text = `${HELLO[city]} · ${city}`
        g.font = '600 13px Urbanist_600SemiBold, system-ui'
        const w = g.measureText(text).width + 20
        const x = Math.max(4, Math.min(size - w - 4, c + p.x - w / 2)), y = Math.max(4, c + p.y - 40)
        g.fillStyle = night ? '#FFFFFF' : '#171824'
        g.beginPath(); g.roundRect(x, y, w, 28, 14); g.fill()
        g.fillStyle = night ? '#171824' : '#FFFFFF'
        g.fillText(text, x + 10, y + 19)
      }

    }
    // Drag to spin it by hand; it keeps a little momentum, then drifts on.
    let angle = rotation.current, speed = 0, held: number | null = null, travelled = 0
    const near = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect(), x = e.clientX - box.left - c, y = e.clientY - box.top - c
      return PLACES.find(([, lon, lat]) => { const p = project(lon, lat, angle, r * 0.992); return p.z > 0.15 && Math.hypot(p.x - x, p.y - y) < 18 })?.[0] ?? ''
    }
    const down = (e: PointerEvent) => { held = e.clientX; travelled = 0; speed = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing' }
    const move = (e: PointerEvent) => {
      if (held === null) {
        const found = near(e)
        if (found !== over) { over = found; canvas.style.cursor = found ? 'pointer' : 'grab'; draw(angle) }
        return
      }
      travelled += Math.abs(e.clientX - held)
      speed = (e.clientX - held) * 0.45; held = e.clientX; angle += speed
      if (reduced) draw(angle)
    }
    const up = (e: PointerEvent) => {
      if (held !== null && travelled < 5) { const found = near(e); picked = found === picked ? '' : found; draw(angle) }
      held = null; canvas.style.cursor = 'grab'
    }
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
    const leave = () => { if (held === null && over) { over = ''; draw(angle) } }
    canvas.addEventListener('pointerleave', leave)
    const tick = (now: number) => {
      if (visible && now - last > 33) {
        if (held === null && !over) { speed *= 0.93; angle += speed + Math.min(0.1, (now - last) / 1000) * 7 }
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
