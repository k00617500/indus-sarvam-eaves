import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../design/theme'
import { CITIES, eachLand } from './geo'
import { MapCredit, mercator, PixelTile } from './PixelTile'
import { useReducedMotion } from './useReducedMotion'

const TOP = mercator(0, 78).y, BOTTOM = mercator(0, -57).y, Z = 2, COUNT = 2 ** Z
const FROM = new Map([[4, 0], [2, 1], [6, 3], [8, 5], [10, 7]])

/** The CARTO world map drawn as pixels, with routes moving between cities. */
export function WorldMap({ width }: { width: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const c = useTheme()
  const [near, setNear] = useState(false)
  /** No connection: draw the built-in dots instead of leaving a hole. */
  const [failed, setFailed] = useState(false)
  const height = Math.round((BOTTOM - TOP) * width), tile = width / COUNT
  useEffect(() => {
    const canvas = ref.current!, ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = width * ratio; canvas.height = height * ratio
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const at = (lon: number, lat: number) => { const p = mercator(lon, lat); return { x: p.x * width, y: (p.y - TOP) * width } }
    const block = (x: number, y: number, s: number, color: string) => { g.fillStyle = color; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s) }
    let frame = 0, visible = false
    const draw = (time: number) => {
      g.clearRect(0, 0, width, height)
      if (failed) eachLand((lon, lat) => { const p = at(lon, lat); block(p.x, p.y, Math.max(2, width / 260), c.muted + '85') })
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
      if (visible) { setNear(true); frame = requestAnimationFrame(draw) }
    })
    seen.observe(canvas)
    draw(0)
    return () => { cancelAnimationFrame(frame); seen.disconnect() }
  }, [width, reduced, c, height, failed])
  const tiles = []
  for (let x = 0; x < COUNT; x++) for (let y = 0; y < COUNT; y++) if ((y + 1) / COUNT > TOP && y / COUNT < BOTTOM)
    tiles.push(<PixelTile key={`${x}/${y}`} z={Z} x={x} y={y} left={x * tile} top={(y / COUNT - TOP) * width} size={tile} cell={width < 500 ? 5 : 7} onFail={() => setFailed(true)} />)
  return <div role="img" aria-label="A pixel world map with routes between cities worldwide" style={{ position: 'relative', width, height, overflow: 'hidden', isolation: 'isolate', borderRadius: 18 }}>
    {near && !failed && tiles}
    <canvas ref={ref} style={{ width, height, display: 'block', position: 'relative' }} />
    {near && !failed && <MapCredit />}
  </div>
}
