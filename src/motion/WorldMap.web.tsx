import { useEffect, useRef } from 'react'
import { useTheme } from '../design/theme'
import { CITIES } from './geo'
import { isLand, RAMP } from './landPixels'
import { useReducedMotion } from './useReducedMotion'

/** Where a place falls on a square web map, from 0 to 1 on both axes. */
const mercator = (lon: number, lat: number) => {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180)
  return { x: (lon + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) }
}
const TOP = mercator(0, 78).y, BOTTOM = mercator(0, -57).y
const FROM = new Map([[4, 0], [2, 1], [6, 3], [8, 5], [10, 7]])

/** The world in white pixels, with routes moving between cities. Colour follows the pointer. */
export function WorldMap({ width }: { width: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const c = useTheme()
  const height = Math.round((BOTTOM - TOP) * width)
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = width * ratio; canvas.height = height * ratio
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const at = (lon: number, lat: number) => { const p = mercator(lon, lat); return { x: p.x * width, y: (p.y - TOP) * width } }
    const block = (x: number, y: number, s: number, color: string) => { g.fillStyle = color; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s) }
    const cell = width < 500 ? 3 : 4.5, land: [number, number][] = []
    for (let y = 0; y < height; y += cell) for (let x = 0; x < width; x += cell) {
      const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * ((y + cell / 2) / width + TOP)))) * 180 / Math.PI
      if (isLand((x + cell / 2) / width * 360 - 180, lat)) land.push([x, y])
    }
    let frame = 0, visible = false, mouse: { x: number; y: number } | null = null, spot = { x: 0, y: 0 }, glow = 0
    const reach = Math.max(110, width * .2)
    const move = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; if (glow < .05) spot = { ...mouse }; if (reduced) draw(0) }
    const leave = () => { mouse = null; if (reduced) draw(0) }
    const draw = (time: number) => {
      g.clearRect(0, 0, width, height)
      glow += ((mouse ? 1 : 0) - glow) * (reduced ? 1 : .12)
      if (mouse) { spot.x += (mouse.x - spot.x) * (reduced ? 1 : .25); spot.y += (mouse.y - spot.y) * (reduced ? 1 : .25) }
      for (const [x, y] of land) {
        const away = glow > .03 ? Math.hypot(x - spot.x, y - spot.y) / (reach * glow) : 1
        g.fillStyle = away < 1 ? RAMP[Math.round(away * 34)]! : '#21363D'
        g.fillRect(x, y, cell - 1.5, cell - 1.5)
      }
      CITIES.forEach(([, lon, lat], i) => {
        const to = at(lon, lat), start = FROM.get(i)
        if (start !== undefined) {
          const from = at(CITIES[start]![1], CITIES[start]![2])
          const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - Math.abs(from.x - to.x) * 0.22 - 6
          const point = (t: number) => ({ x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * mx + t * t * to.x, y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * my + t * t * to.y })
          const t = reduced ? 1 : (time / 3200 + i / CITIES.length) % 1
          for (let k = 0; k <= 40; k++) { const p = point(k / 40), lit = Math.max(0, 1 - Math.abs(t - k / 40) * 6); g.globalAlpha = .35 + lit * .65; block(p.x, p.y, 2 + Math.round(lit * 3), c.signal) }
          g.globalAlpha = 1
        }
        const beat = reduced ? 0 : (time / 1500 + i * .3) % 1
        g.globalAlpha = (1 - beat) * .5; g.strokeStyle = c.accent; const s = 8 + beat * 16; g.strokeRect(to.x - s / 2, to.y - s / 2, s, s); g.globalAlpha = 1
        block(to.x, to.y, 7, c.accent)
      })
      if (!reduced && visible) frame = requestAnimationFrame(draw)
    }
    // Pictures load and routes move only while the map is on screen.
    const seen = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting
      cancelAnimationFrame(frame)
      if (visible) { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw) }
    })
    seen.observe(canvas)
    canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave)
    draw(0)
    return () => { cancelAnimationFrame(frame); seen.disconnect(); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave) }
  }, [width, reduced, c, height])
  return <div role="img" aria-label="A pixel world map with routes between cities worldwide" style={{ position: 'relative', width, height, overflow: 'hidden', background: '#000', borderRadius: 16 }}>
    <canvas ref={ref} style={{ width, height, display: 'block', position: 'relative' }} />
    <span style={{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',color:'#081820',background:'#DFF5E9',display:'flex',alignItems:'center',paddingRight:14,font:'16px Urbanist_500Medium,sans-serif',whiteSpace:'nowrap',pointerEvents:'none'}}><span style={{display:'grid',placeItems:'center',width:40,height:40,marginRight:12,background:'#80ED99'}}>◆</span>{CITIES.length} featured cities</span>
  </div>
}
