import { useEffect, useRef } from 'react'
import { useIsDark } from '../design/theme'
import { CITIES, eachLand, flat, MANILA } from './geo'
import { useReducedMotion } from './useReducedMotion'

/** Dotted world with light travelling from Manila to Indian cities. */
export function WorldMap({ width }: { width: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const night = useIsDark()
  const height = Math.round(width * 0.5)
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = width * ratio; canvas.height = height * ratio
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    // A closer view of Asia on narrow screens.
    const [left, right] = width < 560 ? [0.66, 0.86] : [0, 1]
    const zoom = 1 / (right - left)
    const at = (lon: number, lat: number) => { const p = flat(lon, lat); return { x: (p.x - left) * zoom * width, y: height / 2 + (p.y - (zoom > 1 ? flat(0, 20).y : 0.5)) * width * 0.4 * zoom } }
    const dot = (x: number, y: number, r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    let frame = 0
    const draw = (time: number) => {
      g.clearRect(0, 0, width, height)
      eachLand((lon, lat) => { const p = at(lon, lat); if (p.x > -5 && p.x < width + 5) dot(p.x, p.y, Math.max(0.9, (width * zoom) / 620), night ? 'rgba(160,165,175,0.55)' : 'rgba(40,40,36,0.28)') })
      const from = at(...MANILA)
      CITIES.forEach(([, lon, lat], i) => {
        const to = at(lon, lat)
        const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - Math.abs(from.x - to.x) * 0.35 - i * 4
        g.strokeStyle = 'rgba(232,101,15,0.45)'; g.lineWidth = 1
        g.beginPath(); g.moveTo(from.x, from.y); g.quadraticCurveTo(mx, my, to.x, to.y); g.stroke()
        const t = reduced ? 1 : (time / 2600 + i / CITIES.length) % 1
        const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * mx + t * t * to.x, y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * my + t * t * to.y
        dot(x, y, 2.5, night ? '#FFFFFF' : '#121211'); dot(to.x, to.y, 2.5, '#E8650F')
      })
      dot(from.x, from.y, 3.5, night ? '#FFFFFF' : '#121211')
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
  }, [width, reduced, night])
  return <canvas ref={ref} role="img" aria-label="A dotted world map with lines of light from Manila to Delhi, Mumbai, Chennai, Kolkata and Bengaluru" style={{ width, height, display: 'block' }} />
}
