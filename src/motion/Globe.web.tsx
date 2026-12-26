import { useEffect, useRef } from 'react'
import { countryAt } from '../core/map'
import { lens, project } from './geo'
import { isLand, landPixels, RAMP } from './landPixels'
import { PINS } from './pins'
import { useReducedMotion } from './useReducedMotion'

const RAD = Math.PI / 180, STEP = .87, CLOSE = 2.8
const wrap = (d: number) => ((d % 360) + 540) % 360 - 180
interface Place { lon: number; lat: number }

/** One pixel of land: where it is, the direction it flies in from, whether it sits on a coast, and its own rhythm. */
interface Grain { lon: number; lat: number; x: number; y: number; z: number; coast: boolean; beat: number; hair: number }
let grains: Grain[] | undefined
const makeGrains = () => (grains ??= landPixels(STEP).map(([lon, lat], i) => {
  const r = (k: number) => { const v = Math.sin((i + 1) * k) * 43758.5453; return v - Math.floor(v) }, a = r(12.9898) * 6.283, h = r(78.233) * 2 - 1, w = Math.sqrt(1 - h * h), far = .25 + .85 * Math.cbrt(r(37.719))
  const coast = [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]].some(([x, y]) => !isLand(((lon + x! / Math.max(.3, Math.cos(lat * RAD)) + 540) % 360) - 180, Math.max(-89, Math.min(89, lat + y!))))
  return { lon, lat, x: Math.cos(a) * w * far, y: h * far, z: Math.sin(a) * w * far, coast, beat: r(93.989) * 6.283, hair: r(45.164) }
}))

/**
 * A black globe made of small white pixels. They fly in from a loose cloud and settle into the continents, then keep breathing.
 * Around a drifting point, or wherever the pointer is, they lift off the surface in fine strands. Tapping flies there and stays.
 */
export function Globe({ size, show = -1, onPick, onArea, home = 0 }: { size: number; /** Fly to this pin. */ show?: number; onPick?: (pin: number) => void; /** A tapped area without a pin, by country, or empty after zooming out. */ onArea?: (name: string) => void; /** Change this to zoom back out. */ home?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const props = useRef({ show, onPick, onArea, home }); props.current = { show, onPick, onArea, home }
  const kept = useRef({ angle: -110, tilt: .3 })
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2.5, window.devicePixelRatio || 1), g = canvas.getContext('2d')!
    canvas.width = canvas.height = Math.round(size * ratio)
    const c = size / 2, r = size * .44, land = makeGrains()
    let { angle, tilt } = kept.current
    let born = 0, form = reduced ? 1 : 0, zoom = 1, glow = 0, spin = 0, lift = 0, frame = 0, last = 0, visible = true, dirty = true, rest = 0
    let seen = props.current.show, seenHome = props.current.home
    /** Where it is flying to, and what is coloured. */
    let goal: Place | null = PINS[seen] ?? null, arrived = false, tint: Place | null = goal
    let mouse: { x: number; y: number } | null = null, over = -1
    let held: { id: number; x: number; y: number; at: number } | null = null, travelled = 0

    const surface = (p: Place) => {
      const q = project(p.lon, p.lat, angle, r, tilt)
      return lens(q.x, q.y, q.z, zoom)
    }
    const see = (p: Place) => { const q = surface(p); return { x: c + q.x, y: c + q.y, z: q.z } }
    /** The place on the globe under a point of the picture. */
    const under = (x: number, y: number): Place | null => {
      const dx = (x - c) / r, dy = -(y - c) / r, s = 1 - dx * dx - dy * dy
      if (s <= 0 || Math.hypot(x - c, y - c) > r) return null
      const { x: u, y: v, z: w } = lens(dx, dy, Math.sqrt(s), 1 / zoom)
      const up = v * Math.cos(tilt) + w * Math.sin(tilt), out = w * Math.cos(tilt) - v * Math.sin(tilt)
      return { lat: Math.asin(Math.max(-1, Math.min(1, up))) / RAD, lon: wrap(Math.atan2(u, out) / RAD - angle) }
    }
    const pinNear = (x: number, y: number, reach: number) => {
      let best = reach, found = -1
      PINS.forEach((p, i) => { const q = see(p), d = Math.hypot(q.x - x, q.y - y); if (q.z > .22 && d < best && Math.hypot(q.x - c, q.y - c) < r) { best = d; found = i } })
      return found
    }

    const draw = (now: number) => {
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, size, size)
      g.save(); g.beginPath(); g.arc(c, c, zoom > 1.15 ? r : size, 0, 7); g.clip()
      const sea = g.createRadialGradient(c - r*.32, c - r*.37, 0, c, c, r)
      sea.addColorStop(0, '#14363A'); sea.addColorStop(.62, '#0B2028')
      sea.addColorStop(.94, '#041015'); sea.addColorStop(1, '#12353E')
      g.fillStyle = sea; g.beginPath(); g.arc(c,c,r,0,Math.PI*2); g.fill()
      const f = tint, a = f ? f.lat * RAD : 0, fx = f ? Math.cos(a) * Math.cos(f.lon * RAD) : 0, fy = f ? Math.cos(a) * Math.sin(f.lon * RAD) : 0, fz = Math.sin(a)
      const reach = (goal ? 34 : 24) * glow
      if (f && glow > .02) {
        const q = see(f), light = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * .88)
        light.addColorStop(0, `rgba(87,204,153,${.3 * glow})`); light.addColorStop(.5, `rgba(56,163,165,${.16 * glow})`); light.addColorStop(1, 'rgba(34,87,122,0)')
        g.fillStyle = light; g.fillRect(0, 0, size, size)
      }
      // Whole device pixels keep every square sharp.
      g.setTransform(1, 0, 0, 1, 0, 0)
      const edge = r + 6, beat = now / 1000, side = Math.min(2.65, Math.max(1.3, STEP * RAD * r * zoom * .42))
      // Without a chosen place, the strands wander slowly over the globe.
      const wander = { lon: -angle + Math.sin(beat * .21) * 34, lat: 18 + Math.sin(beat * .16) * 30 }, w = f && glow > .3 ? f : wander
      const wa = w.lat * RAD, wx = Math.cos(wa) * Math.cos(w.lon * RAD), wy = Math.cos(wa) * Math.sin(w.lon * RAD), wz = Math.sin(wa), span = (f && glow > .3 ? 26 : 38) / Math.sqrt(zoom)
      const cn = Math.cos(tilt), sn = Math.sin(tilt)
      const strands = new Path2D(), lit = new Path2D()
      const limit = Math.cos(Math.PI / (2 * zoom))
      for (let i = 0; i < land.length; i++) {
        const p = land[i]!, raw = project(p.lon,p.lat,angle,r,tilt)
        if (form >= 1 && raw.z <= limit) continue
        const q = lens(raw.x,raw.y,raw.z,zoom)
        // Each pixel arrives in its own time, so the continents gather instead of fading in.
        const own = form >= 1 ? 1 : Math.max(0, Math.min(1, form * 1.7 - p.hair * .7)), m = own * own * (3 - 2 * own)
        if (m >= 1 && q.z <= .02) continue
        const b = p.lat * RAD, cb = Math.cos(b), dot = cb * (Math.cos(p.lon * RAD) * wx + Math.sin(p.lon * RAD) * wy) + Math.sin(b) * wz
        const away = Math.acos(Math.max(-1, Math.min(1, dot))) / RAD, near = away < span ? (1 - away / span) ** 2 : 0
        const wave = reduced ? 0 : Math.sin(beat * 1.5 + p.beat) * .004 + Math.sin(away * .16 - beat * 2.2) * .006 + near * .035 * (.5 + .5 * Math.sin(beat * 2.4 + p.beat))
        let x = q.x * (1 + wave), y = q.y * (1 + wave), z = q.z
        if (m < 1) { const k = 1 - m, turn = k * 2.4, cx = Math.cos(turn), sx = Math.sin(turn), ax = p.x * cx - p.z * sx, az = p.x * sx + p.z * cx, ay = p.y * cn - az * sn * .4; x = x * m + ax * r * k; y = y * m + ay * r * k; z = z * m + (az * .5 + .5) * k }
        const px = c + x, py = c + y
        if (Math.abs(px - c) > edge || Math.abs(py - c) > edge || z <= .02) continue
        const far = f && reach > 1 ? Math.acos(Math.max(-1, Math.min(1, cb * (Math.cos(p.lon * RAD) * fx + Math.sin(p.lon * RAD) * fy) + Math.sin(b) * fz))) / RAD : 999
        const color = far < reach ? RAMP[Math.round(far / reach * 60)]! : p.coast ? '#DFF5E9' : '#66C299'
        const d = Math.max(ratio > 1.4 ? 2 : 1, Math.round(side * (p.coast ? 1.12 : .86) * (.55 + .45 * z) * ratio))
        g.globalAlpha = Math.min(1, (p.coast ? 1.1 : .66 + .2 * Math.sin(beat * 1.1 + p.beat)) * (.3 + z * .85) + near * .5); g.fillStyle = color
        g.beginPath(); g.ellipse(px * ratio, py * ratio, d * .53 * Math.max(.16,z), d * .53, Math.atan2(y,x), 0, Math.PI * 2); g.fill()
        // Fine strands stand up from the surface, longest at the middle.
        if (near > .03 && m >= 1 && p.hair > .3) {
          const long = 1 + wave + near * (.14 + p.hair * .3) * (reduced ? .8 : .75 + .25 * Math.sin(beat * 1.7 + p.beat)), path = p.hair > .9 ? lit : strands
          path.moveTo(px * ratio, py * ratio); path.lineTo((c + q.x * long) * ratio, (c + q.y * long) * ratio)
        }
      }
      g.globalAlpha = 1; g.lineWidth = Math.max(.6, ratio * .5); g.strokeStyle = f && glow > .3 ? 'rgba(128,237,153,.34)' : 'rgba(255,255,255,.4)'; g.stroke(strands)
      g.lineWidth = Math.max(1, ratio * .75); g.strokeStyle = f && glow > .3 ? 'rgba(222,244,232,.75)' : 'rgba(255,255,255,.8)'; g.stroke(lit)
      g.globalAlpha = 1; g.setTransform(ratio, 0, 0, ratio, 0, 0)
      const shade = g.createRadialGradient(c,c,r*.45,c,c,r)
      shade.addColorStop(0, 'rgba(0,5,12,0)'); shade.addColorStop(.87,'rgba(0,5,12,.28)'); shade.addColorStop(1,'rgba(0,5,12,.66)')
      g.fillStyle = shade; g.beginPath(); g.arc(c,c,r,0,Math.PI*2); g.fill()
      const label = (text: string, x: number, y: number, strong: boolean) => {
        g.font = `500 ${strong ? 15 : 13}px Urbanist_500Medium, system-ui`
        const w = g.measureText(text).width + 20, half = Math.sqrt(Math.max(0, r * r - (y - c) ** 2)) - 6, left = Math.max(c - half, Math.min(c + half - w, x - w / 2))
        g.fillStyle = strong ? '#fff' : '#000000C8'; g.beginPath(); g.roundRect(left, y - 15, w, 30, 15); g.fill()
        g.fillStyle = strong ? '#0B0C10' : '#fff'; g.fillText(text, left + 10, y + 5)
      }
      const named = over >= 0 ? over : props.current.show
      if (form >= .8) PINS.forEach((pin, i) => {
        const q = see(pin)
        if (q.z <= .22) return
        const on = i === named, s = on ? 7 : zoom > 1.3 ? 4.5 : 3
        if (!reduced) { const beat = (now / 2600 + i * .37) % 1; g.globalAlpha = (1 - beat) * .55 * q.z; g.strokeStyle = '#80ED99'; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x, q.y, s + beat * 13, 0, 7); g.stroke(); g.globalAlpha = 1 }
        g.fillStyle = '#000'; g.beginPath(); g.arc(q.x, q.y, s + 3, 0, 7); g.fill()
        g.fillStyle = '#80ED99'; g.beginPath(); g.arc(q.x, q.y, s, 0, 7); g.fill()
        if (!on && zoom > 2 && q.z > .58) label(pin.city, q.x, q.y + 26, false)
      })
      const pin = PINS[named]
      if (pin) { const q = see(pin); if (q.z > .22) label(`${pin.hello} · ${pin.city}`, q.x, Math.max(c - r * .82, q.y - 32), true) }
      g.restore()
      g.strokeStyle = `rgba(255,255,255,${.07 + .2 * Math.min(1, Math.max(0, zoom - 1))})`; g.lineWidth = 1; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke()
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
      if (props.current.home !== seenHome) { seenHome = props.current.home; goal = null; dirty = true; if (!reduced) { form = .45; born = now - 1170 } }
      if (visible) {
        if (form < 1) { born ||= now; form = Math.min(1, (now - born) / 2600); dirty = true }
        const quick = reduced ? 1 : 1 - Math.exp(-dt / 170), soft = reduced ? 1 : 1 - Math.exp(-dt / 260)
        const look = !goal && !held && mouse
        const aim = goal ? CLOSE : 1
        zoom += (aim - zoom) * soft
        // Hover lights the point under the cursor without moving the target.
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
