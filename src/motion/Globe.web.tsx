import { useEffect, useRef } from 'react'
import { countryAt } from '../core/map'
import { project } from './geo'
import { landPixels, RAMP } from './landPixels'
import { PINS } from './pins'
import { useReducedMotion } from './useReducedMotion'

const RAD = Math.PI / 180, COARSE = 2.4, FINE = 1.05, CLOSE = 2.8
const wrap = (d: number) => ((d % 360) + 540) % 360 - 180
interface Place { lon: number; lat: number }

/**
 * A black globe with white pixels for land. Pointing at it brings that area closer and colours it.
 * Tapping flies there and stays. The outline never changes size: only what is inside it does.
 */
export function Globe({ size, show = -1, onPick, onArea, home = 0 }: { size: number; /** Fly to this pin. */ show?: number; onPick?: (pin: number) => void; /** A tapped area without a pin, by country, or empty after zooming out. */ onArea?: (name: string) => void; /** Change this to zoom back out. */ home?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const props = useRef({ show, onPick, onArea, home }); props.current = { show, onPick, onArea, home }
  const kept = useRef({ angle: -110, tilt: .3 })
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2.5, window.devicePixelRatio || 1), g = canvas.getContext('2d')!
    canvas.width = canvas.height = Math.round(size * ratio)
    const c = size / 2, r = size * .47, coarse = landPixels(COARSE), fine = landPixels(FINE)
    let { angle, tilt } = kept.current
    let zoom = 1, ox = 0, oy = 0, glow = 0, spin = 0, lift = 0, frame = 0, last = 0, visible = true, dirty = true, rest = 0
    let seen = props.current.show, seenHome = props.current.home
    /** Where it is flying to, and what is coloured. */
    let goal: Place | null = PINS[seen] ?? null, arrived = false, tint: Place | null = goal
    let mouse: { x: number; y: number } | null = null, over = -1
    let held: { id: number; x: number; y: number; at: number } | null = null, travelled = 0

    const see = (p: Place) => { const q = project(p.lon, p.lat, angle, r * zoom, tilt); return { x: c + ox + q.x, y: c + oy + q.y, z: q.z } }
    /** The place on the globe under a point of the picture. */
    const under = (x: number, y: number): Place | null => {
      const u = (x - c - ox) / (r * zoom), v = -(y - c - oy) / (r * zoom), s = 1 - u * u - v * v
      if (s <= 0 || Math.hypot(x - c, y - c) > r) return null
      const w = Math.sqrt(s), up = v * Math.cos(tilt) + w * Math.sin(tilt), out = w * Math.cos(tilt) - v * Math.sin(tilt)
      return { lat: Math.asin(Math.max(-1, Math.min(1, up))) / RAD, lon: wrap(Math.atan2(u, out) / RAD - angle) }
    }
    const pinNear = (x: number, y: number, reach: number) => {
      let best = reach, found = -1
      PINS.forEach((p, i) => { const q = see(p), d = Math.hypot(q.x - x, q.y - y); if (q.z > .1 && d < best && Math.hypot(q.x - c, q.y - c) < r) { best = d; found = i } })
      return found
    }

    const draw = (now: number) => {
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, size, size)
      g.save(); g.beginPath(); g.arc(c, c, r, 0, 7); g.clip()
      g.fillStyle = '#000'; g.fillRect(0, 0, size, size)
      const f = tint, a = f ? f.lat * RAD : 0, fx = f ? Math.cos(a) * Math.cos(f.lon * RAD) : 0, fy = f ? Math.cos(a) * Math.sin(f.lon * RAD) : 0, fz = Math.sin(a)
      const reach = (goal ? 34 : 24) * glow
      if (f && glow > .02) {
        const q = see(f), light = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * zoom * .62)
        light.addColorStop(0, `rgba(77,141,255,${.34 * glow})`); light.addColorStop(.5, `rgba(160,107,255,${.18 * glow})`); light.addColorStop(1, 'rgba(255,111,181,0)')
        g.fillStyle = light; g.fillRect(0, 0, size, size)
      }
      // Whole device pixels keep every square sharp.
      g.setTransform(1, 0, 0, 1, 0, 0)
      const mix = Math.max(0, Math.min(1, (zoom - 1.45) / .4)), edge = r + 6
      for (const [cells, step, share] of [[coarse, COARSE, 1 - mix], [fine, FINE, mix]] as const) {
        if (share <= .01) continue
        const side = step * RAD * r * zoom * .7
        for (const [lon, lat] of cells) {
          const q = project(lon, lat, angle, r * zoom, tilt)
          if (q.z <= .03) continue
          const x = c + ox + q.x, y = c + oy + q.y
          if (Math.abs(x - c) > edge || Math.abs(y - c) > edge) continue
          let color = '#fff'
          if (reach > 1) {
            const b = lat * RAD, dot = Math.cos(b) * (Math.cos(lon * RAD) * fx + Math.sin(lon * RAD) * fy) + Math.sin(b) * fz, away = Math.acos(Math.max(-1, Math.min(1, dot))) / RAD
            if (away < reach) color = RAMP[Math.round(away / reach * 60)]!
          }
          const d = Math.max(2, Math.round(side * (.62 + .38 * q.z) * ratio))
          g.globalAlpha = share * Math.min(1, .3 + q.z); g.fillStyle = color
          g.fillRect(Math.round(x * ratio - d / 2), Math.round(y * ratio - d / 2), d, d)
        }
      }
      g.globalAlpha = 1; g.setTransform(ratio, 0, 0, ratio, 0, 0)
      const label = (text: string, x: number, y: number, strong: boolean) => {
        g.font = `500 ${strong ? 15 : 13}px Urbanist_500Medium, system-ui`
        const w = g.measureText(text).width + 20, half = Math.sqrt(Math.max(0, r * r - (y - c) ** 2)) - 6, left = Math.max(c - half, Math.min(c + half - w, x - w / 2))
        g.fillStyle = strong ? '#fff' : '#000000C8'; g.beginPath(); g.roundRect(left, y - 15, w, 30, 15); g.fill()
        g.fillStyle = strong ? '#0B0C10' : '#fff'; g.fillText(text, left + 10, y + 5)
      }
      const named = over >= 0 ? over : props.current.show
      PINS.forEach((pin, i) => {
        const q = see(pin)
        if (q.z <= .1) return
        const on = i === named, s = on ? 8 : 5.5
        if (!reduced) { const beat = (now / 2600 + i * .37) % 1; g.globalAlpha = (1 - beat) * .55 * q.z; g.strokeStyle = '#DFFA56'; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x, q.y, s + beat * 13, 0, 7); g.stroke(); g.globalAlpha = 1 }
        g.fillStyle = '#000'; g.beginPath(); g.arc(q.x, q.y, s + 3, 0, 7); g.fill()
        g.fillStyle = '#DFFA56'; g.beginPath(); g.arc(q.x, q.y, s, 0, 7); g.fill()
        if (!on && zoom > 2 && q.z > .75) label(pin.city, q.x, q.y + 26, false)
      })
      const pin = PINS[named]
      if (pin) { const q = see(pin); if (q.z > .1) label(`${pin.hello} · ${pin.city}`, q.x, Math.max(c - r * .82, q.y - 32), true) }
      g.restore()
      g.strokeStyle = '#FFFFFF55'; g.lineWidth = 1; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke()
    }

    const at = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); return { x: (e.clientX - b.left) * size / b.width, y: (e.clientY - b.top) * size / b.height } }
    const inside = (p: { x: number; y: number }) => Math.hypot(p.x - c, p.y - c) < r
    const down = (e: PointerEvent) => { if (held || !inside(at(e))) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp }; travelled = 0; spin = lift = 0; canvas.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => {
      const p = at(e)
      if (e.pointerType === 'mouse') mouse = inside(p) ? p : null
      if (!held) { over = pinNear(p.x, p.y, 20); canvas.style.cursor = over >= 0 ? 'pointer' : inside(p) ? 'grab' : 'default'; dirty = true; return }
      if (e.pointerId !== held.id) return
      const dx = e.clientX - held.x, dy = e.clientY - held.y, dt = Math.max(1, e.timeStamp - held.at)
      travelled += Math.hypot(dx, dy)
      if (travelled < 5) return
      canvas.style.cursor = 'grabbing'; arrived = true
      // The surface follows the hand exactly, at any zoom.
      const turn = dx / (r * zoom) / RAD / Math.max(.35, Math.cos(tilt)), nod = e.pointerType === 'touch' ? 0 : dy / (r * zoom)
      angle += turn; tilt = Math.max(-1.35, Math.min(1.35, tilt + nod))
      spin = spin * .6 + turn / dt * .4; lift = lift * .6 + nod / dt * .4
      held = { ...held, x: e.clientX, y: e.clientY, at: e.timeStamp }; dirty = true
    }
    const out = () => { goal = null; if (props.current.show >= 0) props.current.onPick?.(-1); props.current.onArea?.('') }
    const up = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return
      const still = e.timeStamp - held.at > 90
      held = null; rest = performance.now() + 2200; canvas.style.cursor = 'grab'; dirty = true
      if (still) spin = lift = 0
      if (e.type !== 'pointerup' || travelled >= 5) return
      const p = at(e), pin = pinNear(p.x, p.y, e.pointerType === 'mouse' ? 20 : 30), place = under(p.x, p.y)
      if (pin >= 0) { if (pin === props.current.show) return out(); goal = tint = PINS[pin]!; arrived = false; props.current.onPick?.(pin); return }
      if (!place) return
      // A second tap on the same area steps back out.
      if (goal && Math.hypot(wrap(goal.lon - place.lon) * Math.cos(place.lat * RAD), goal.lat - place.lat) < 7) return out()
      if (props.current.show >= 0) props.current.onPick?.(-1)
      goal = tint = place; arrived = false; props.current.onArea?.(countryAt(place) ?? 'Open water')
    }
    const leave = () => { mouse = null; over = -1; dirty = true }

    const tick = (now: number) => {
      const dt = Math.min(48, now - last); last = now
      if (props.current.show !== seen) { seen = props.current.show; const pin = PINS[seen]; if (pin) { goal = tint = pin; arrived = false } dirty = true }
      if (props.current.home !== seenHome) { seenHome = props.current.home; goal = null; dirty = true }
      if (visible) {
        const quick = reduced ? 1 : 1 - Math.exp(-dt / 170), soft = reduced ? 1 : 1 - Math.exp(-dt / 260)
        const look = !goal && !held && mouse
        const aim = goal ? CLOSE : look ? 1.45 : 1
        zoom += (aim - zoom) * soft
        // While pointing, what is under the pointer stays under it.
        ox += ((look ? (mouse!.x - c) * (1 - zoom) : 0) - ox) * quick; oy += ((look ? (mouse!.y - c) * (1 - zoom) : 0) - oy) * quick
        if (look) { const p = under(mouse!.x, mouse!.y); if (p) tint = tint && glow > .05 ? { lon: tint.lon + wrap(p.lon - tint.lon) * quick, lat: tint.lat + (p.lat - tint.lat) * quick } : p }
        glow += ((goal || look ? 1 : 0) - glow) * soft
        if (goal && !arrived && !held) {
          const dx = wrap(-goal.lon - angle), dy = Math.max(-1.35, Math.min(1.35, goal.lat * RAD)) - tilt
          angle += dx * quick; tilt += dy * quick
          if (Math.abs(dx) < .05 && Math.abs(dy) < .001) arrived = true
        } else if (!held) {
          angle += spin * dt; tilt = Math.max(-1.35, Math.min(1.35, tilt + lift * dt)); spin *= Math.exp(-dt / 620); lift *= Math.exp(-dt / 420)
          if (!reduced && !goal && !mouse && now > rest) { angle += dt * .006; tilt += (.3 - tilt) * (1 - Math.exp(-dt / 2500)) }
        }
        const moving = Math.abs(aim - zoom) > .002 || Math.abs(spin) > .0005 || (goal && !arrived) || Math.abs((goal || look ? 1 : 0) - glow) > .01
        if (!reduced || dirty || moving || held) { draw(now); dirty = !!moving }
        kept.current = { angle, tilt }
      }
      frame = requestAnimationFrame(tick)
    }
    const events: [string, (e: PointerEvent) => void][] = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', leave]]
    events.forEach(([n, f]) => canvas.addEventListener(n, f as EventListener))
    const watch = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting })
    watch.observe(canvas)
    void document.fonts?.ready.then(() => { dirty = true })
    draw(0); frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); events.forEach(([n, f]) => canvas.removeEventListener(n, f as EventListener)) }
  }, [size, reduced])
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size, maxWidth: '100%', display: 'block', cursor: 'grab', touchAction: 'pan-y' }} />
}
