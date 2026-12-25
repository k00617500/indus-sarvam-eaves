import { useTheme } from '../design/theme'
import { useEffect, useRef } from 'react'
import { CITIES, eachLand, flat } from './geo'
import { useReducedMotion } from './useReducedMotion'

/** Dotted world with independent city pairs. */
export function WorldMap({ width }: { width: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const c = useTheme()
  const height = Math.round(width * 0.5)
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = width * ratio; canvas.height = height * ratio
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const at = (lon: number, lat: number) => { const p = flat(lon, lat); return { x: p.x * width, y: height / 2 + (p.y - 0.5) * width * 0.4 } }
    const dot = (x: number, y: number, r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    let frame = 0
    const draw = (time: number) => {
      g.clearRect(0, 0, width, height)
      eachLand((lon, lat) => { const p = at(lon, lat); if (p.x > -5 && p.x < width + 5) dot(p.x, p.y, Math.max(0.9, width / 620), c.muted + '85') })
      CITIES.forEach(([, lon, lat], i) => {
        const to = at(lon, lat)
        const start = new Map([[4,0], [2,1], [6,3], [8,5], [10,7]]).get(i)
        if (start === undefined) return dot(to.x, to.y, 3, c.land)
        const prev = CITIES[start]!
        const from = at(prev[1], prev[2])
        const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - Math.abs(from.x - to.x) * 0.29 - 6
        g.strokeStyle = c.signal + 'AD'; g.lineWidth = 1.35
        g.beginPath(); g.moveTo(from.x, from.y); g.quadraticCurveTo(mx, my, to.x, to.y); g.stroke()
        const t = reduced ? 1 : (time / 2600 + i / CITIES.length) % 1
        const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * mx + t * t * to.x, y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * my + t * t * to.y
        dot(x, y, 2.5, c.ink); dot(to.x, to.y, 2.5, c.land)
      })
      if (!reduced && visible) frame = requestAnimationFrame(draw)
    }
    // Stop while scrolled away or behind another screen, and start again when seen.
    let visible = true
    const seen = new IntersectionObserver(([e]) => {
      const now = !!e?.isIntersecting
      if (now === visible) return
      visible = now
      cancelAnimationFrame(frame)
      if (now) frame = requestAnimationFrame(draw)
    })
    seen.observe(canvas)
    frame = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(frame); seen.disconnect() }
  }, [width, reduced, c, height])
  return <canvas ref={ref} role="img" aria-label="A dotted world map with routes between cities worldwide" style={{ width, height, display: 'block' }} />
}
