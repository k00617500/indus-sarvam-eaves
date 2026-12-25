import { useEffect, useRef } from 'react'
import { eachLand, project } from './geo'
import { PINS } from './pins'
import { useReducedMotion } from './useReducedMotion'

const wrap = (d: number) => ((d % 360) + 540) % 360 - 180
/** A black globe with white pixels for land. It turns by hand or by itself, never changes size, and each pin can be tapped. */
export function Globe({ size, show = -1, onPick }: { size: number; /** Turn to this pin. */ show?: number; onPick?: (pin: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const wanted = useRef(show), pick = useRef(onPick), rotation = useRef(-110)
  wanted.current = show; pick.current = onPick
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1), g = canvas.getContext('2d')!
    canvas.width = canvas.height = size * ratio
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const c = size / 2, r = size * .46, unit = size / 400
    let angle = rotation.current, tilt = .3, speed = 0, frame = 0, last = 0, visible = true, over = -1, rest = 0, settled = false
    let held: { x: number; y: number; id: number } | null = null, travelled = 0, seen = wanted.current
    // Thin the pixels near the poles, where an even grid would bunch into lines.
    const land: [number, number][] = []
    let line = NaN, next = -999
    eachLand((lon, lat) => { if (lat !== line) { line = lat; next = -999 } if (lon >= next) { land.push([lon, lat]); next = lon + 2.6 / Math.max(.2, Math.cos(lat * Math.PI / 180)) } })

    const draw = (now: number) => {
      rotation.current = angle
      g.clearRect(0, 0, size, size)
      g.fillStyle = '#000000'; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill()
      g.strokeStyle = '#FFFFFF38'; g.lineWidth = 1; g.stroke()
      g.fillStyle = '#FFFFFF'
      for (const [lon, lat] of land) {
        const p = project(lon, lat, angle, r * .985, tilt)
        if (p.z <= .02) continue
        const d = Math.max(1.4, r * .026 * (.55 + .45 * p.z))
        g.globalAlpha = .22 + .78 * p.z
        g.fillRect(c + p.x - d / 2, c + p.y - d / 2, d, d)
      }
      g.globalAlpha = 1
      const open = wanted.current
      PINS.forEach((pin, i) => {
        const p = project(pin.lon, pin.lat, angle, r * .985, tilt)
        if (p.z <= .12) return
        const x = c + p.x, y = c + p.y, on = i === open || i === over
        if (!reduced) {
          const beat = (now / 2600 + i * .37) % 1
          g.globalAlpha = (1 - beat) * .5 * p.z; g.strokeStyle = '#DFFA56'; g.lineWidth = 1
          g.beginPath(); g.arc(x, y, unit * (5 + beat * 12), 0, 7); g.stroke(); g.globalAlpha = 1
        }
        g.fillStyle = '#000000'; g.beginPath(); g.arc(x, y, unit * (on ? 9 : 7), 0, 7); g.fill()
        g.fillStyle = '#DFFA56'; g.beginPath(); g.arc(x, y, unit * (on ? 7 : 5), 0, 7); g.fill()
      })
      const named = over >= 0 ? over : open, pin = PINS[named]
      if (!pin) return
      const p = project(pin.lon, pin.lat, angle, r * .985, tilt)
      if (p.z <= .12) return
      g.font = '500 14px Urbanist_500Medium, system-ui'
      const text = `${pin.hello} · ${pin.city}`, w = g.measureText(text).width + 20, x = Math.max(2, Math.min(size - w - 2, c + p.x - w / 2)), y = Math.max(2, c + p.y - 44)
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(x, y, w, 28, 6); g.fill()
      g.fillStyle = '#0B0C10'; g.fillText(text, x + 10, y + 19)
    }
    const near = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect(), x = e.clientX - box.left - c, y = e.clientY - box.top - c
      let best = e.pointerType === 'mouse' ? 18 : 28, found = -1
      PINS.forEach((pin, i) => { const p = project(pin.lon, pin.lat, angle, r * .985, tilt), d = Math.hypot(p.x - x, p.y - y); if (p.z > .12 && d < best) { best = d; found = i } })
      return found
    }
    const down = (e: PointerEvent) => { held = { x: e.clientX, y: e.clientY, id: e.pointerId }; travelled = 0; speed = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing' }
    const move = (e: PointerEvent) => {
      if (!held) { const found = near(e); if (found !== over) { over = found; canvas.style.cursor = found >= 0 ? 'pointer' : 'grab'; if (reduced) draw(performance.now()) } return }
      if (e.pointerId !== held.id) return
      const dx = e.clientX - held.x, dy = e.clientY - held.y
      travelled += Math.abs(dx) + Math.abs(dy)
      speed = dx * 62 / r; angle += speed; settled = true
      if (e.pointerType === 'mouse') tilt = Math.max(-1, Math.min(1, tilt + dy / r))
      held = { ...held, x: e.clientX, y: e.clientY }
      if (reduced) draw(performance.now())
    }
    const up = (e: PointerEvent) => {
      if (held && e.type === 'pointerup' && travelled < 6) { const found = near(e); if (found >= 0) pick.current?.(found) }
      held = null; rest = performance.now() + 1500; canvas.style.cursor = 'grab'
    }
    const leave = () => { if (!held && over >= 0) { over = -1; if (reduced) draw(performance.now()) } }
    const tick = (now: number) => {
      const dt = Math.min(50, now - last)
      if (wanted.current !== seen) { seen = wanted.current; settled = false; speed = 0 }
      const pin = PINS[seen]
      if (visible && (!reduced || held || (pin && !settled))) {
        if (!held && pin && !settled) {
          const ease = reduced ? 1 : 1 - Math.exp(-dt / 160), dx = wrap(-pin.lon - angle), dy = Math.max(-1, Math.min(1, pin.lat * Math.PI / 180)) - tilt
          angle += dx * ease; tilt += dy * ease
          if (Math.abs(dx) < .1 && Math.abs(dy) < .002) settled = true
        } else if (!held) {
          speed *= Math.exp(-dt / 320); angle += speed * dt / 16
          // It waits while someone looks at a pin.
          if (!pin && over < 0 && now > rest) angle += dt * .005
        }
        draw(now)
      }
      last = now
      frame = requestAnimationFrame(tick)
    }
    const events: [string, (e: PointerEvent) => void][] = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', leave]]
    events.forEach(([n, f]) => canvas.addEventListener(n, f as EventListener))
    const watch = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting })
    watch.observe(canvas)
    draw(0); void document.fonts?.ready.then(() => draw(performance.now()))
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); events.forEach(([n, f]) => canvas.removeEventListener(n, f as EventListener)) }
  }, [size, reduced])
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size, maxWidth: '100%', display: 'block', cursor: 'grab', touchAction: 'pan-y' }} />
}
