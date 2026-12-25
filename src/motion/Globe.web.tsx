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
export const greeting = (i: number) => { const city = PLACES[i % PLACES.length]![0]; return `${HELLO[city]} · ${city}` }
export function Globe({ size, show = -1 }: { size: number; /** Turn to this city and show its greeting. */ show?: number }) {
  const wanted = useRef(-1)
  wanted.current = show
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
    let tilt = 0.32
    const spot = (lon: number, lat: number, turn: number, radius: number) => project(lon, lat, turn, radius, tilt)
    let frame = 0, last = 0, visible = true, over = '', picked = ''
    // Thin the dots near the poles, where a square degree grid bunches them into lines.
    const land: [number, number][] = []
    let row = NaN, next = -999
    eachLand((lon, lat) => {
      if (lat !== row) { row = lat; next = -999 }
      if (lon >= next) { land.push([lon, lat]); next = lon + 2.6 / Math.max(0.2, Math.cos(lat * Math.PI / 180)) }
    })
    const born = performance.now()
    const draw = (turn: number) => {
      g.clearRect(0, 0, size, size)
      rotation.current = turn
      const night = colors.bg === '#000000'
      const now = performance.now(), grow = reduced ? 1 : Math.min(1, (now - born) / 900), R = r * (0.82 + 0.18 * (1 - (1 - grow) ** 3))
      const air = g.createRadialGradient(c, c, R * 0.86, c, c, R * 1.1)
      air.addColorStop(0, night ? '#6F7BFF00' : '#8FA8FF00')
      air.addColorStop(.55, night ? '#6F7BFF55' : '#8FA8FF40')
      air.addColorStop(1, night ? '#6F7BFF00' : '#8FA8FF00')
      g.fillStyle = air; g.fillRect(0, 0, size, size)
      const sea = g.createRadialGradient(c - R * 0.45, c - R * 0.5, R * 0.1, c, c, R)
      sea.addColorStop(0, night ? '#2B3A9E' : '#FFFFFF')
      sea.addColorStop(.6, night ? '#10163F' : '#EAF2FF')
      sea.addColorStop(1, night ? '#04050F' : '#D3E2FF')
      g.fillStyle = sea; g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill()
      const paint = g.createLinearGradient(c - R, c - R, c + R, c + R)
      paint.addColorStop(0, night ? '#8FB4FF' : '#3457D5')
      paint.addColorStop(.5, night ? '#C9A2FF' : '#6B3FC4')
      paint.addColorStop(1, night ? '#69F9D0' : '#0F8F76')
      g.fillStyle = paint
      for (const [lon, lat] of land) {
        const p = spot(lon, lat, turn, R * 0.992)
        g.globalAlpha = p.z > 0 ? 0.55 + p.z * 0.45 : 0.1
        const d = size / 336 * (p.z > 0 ? 0.8 + p.z * 0.85 : 0.5)
        g.beginPath(); g.arc(c + p.x, c + p.y, d, 0, Math.PI * 2); g.fill()
      }
      g.globalAlpha = 1
      // Greetings travelling from city to city.
      const step = reduced ? 0 : now / 2600, k = Math.floor(step), t = step - k
      const from = PLACES[k % PLACES.length]!, to = PLACES[(k + 5) % PLACES.length]!
      const a = spot(from[1], from[2], turn, R), b = spot(to[1], to[2], turn, R)
      if (!reduced && a.z > 0 && b.z > 0) {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, len = Math.hypot(mx, my) || 1
        const qx = c + mx + mx / len * R * 0.3, qy = c + my + my / len * R * 0.3
        g.strokeStyle = night ? '#DFFA56' : '#482DAA'; g.lineWidth = 1.5; g.lineCap = 'round'
        g.beginPath()
        for (let i = 0; i <= 24; i++) {
          const u = Math.max(0, t - 0.45) + (Math.min(1, t * 1.45) - Math.max(0, t - 0.45)) * i / 24
          const x = (1 - u) ** 2 * (c + a.x) + 2 * (1 - u) * u * qx + u * u * (c + b.x), y = (1 - u) ** 2 * (c + a.y) + 2 * (1 - u) * u * qy + u * u * (c + b.y)
          if (i) g.lineTo(x, y); else g.moveTo(x, y)
        }
        g.stroke()
      }
      // One greeting at a time shows by itself, until the visitor picks or points at one.
      const facing = PLACES.filter(([, lon, lat]) => spot(lon, lat, turn, R).z > 0.6)
      const auto = !over && !picked && facing.length ? facing[Math.floor(now / 3200) % facing.length]![0] : ''
      for (const [city, lon, lat] of PLACES) {
        const p = spot(lon, lat, turn, R * 0.992)
        if (p.z <= 0.15) continue
        const hot = city === over || city === auto, open = city === picked
        g.fillStyle = night ? '#DFFA56' : '#482DAA'
        if (!reduced) {
          const beat = (now / 1400 + lon / 90) % 1
          g.globalAlpha = (1 - beat) * 0.5; g.strokeStyle = g.fillStyle; g.lineWidth = 1
          g.beginPath(); g.arc(c + p.x, c + p.y, size / 336 * (3 + Math.abs(beat) * 9), 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1
        }
        g.beginPath(); g.arc(c + p.x, c + p.y, size / 336 * (hot || open ? 5 : 3), 0, Math.PI * 2); g.fill()
        if (!hot && !open) continue
        const text = `${HELLO[city]} · ${city}`
        g.font = '500 13px Urbanist_500Medium, system-ui'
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
      return PLACES.find(([, lon, lat]) => { const p = spot(lon, lat, angle, r * 0.992); return p.z > 0.15 && Math.hypot(p.x - x, p.y - y) < 18 })?.[0] ?? ''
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
      if (e.pointerType === 'mouse') tilt = Math.max(-0.9, Math.min(0.9, tilt + e.movementY * 0.006))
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
    let shown = -1, goal: number | null = null
    const tick = (now: number) => {
      if (wanted.current !== shown) {
        shown = wanted.current
        const place = PLACES[Math.max(0, shown) % PLACES.length]!
        if (shown >= 0) { picked = place[0]; goal = angle + ((((-place[1] - angle) % 360) + 540) % 360) - 180 }
      }
      if (visible && now - last > 16) {
        if (held !== null) goal = null
        if (goal !== null) { angle += (goal - angle) * .09; if (Math.abs(goal - angle) < .3) goal = null }
        else if (held === null && !over && !picked) { speed *= 0.93; angle += speed * 0.5 + Math.min(0.1, (now - last) / 1000) * 9 }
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
      canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up)
    }
  }, [size, reduced, colors])
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size, display: 'block', cursor: 'grab', touchAction: 'pan-y' }} />
}
