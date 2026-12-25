import { useEffect, useRef } from 'react'
import { eachLand } from './geo'

/** Where a place falls on a square web map, from 0 to 1 on both axes. */
export const mercator = (lon: number, lat: number) => {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180)
  return { x: (lon + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) }
}
export function PixelTile({ z, x, y, left, top, size, cell = 8 }: { z: number; x: number; y: number; left: number; top: number; size: number; cell?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const blocks = Math.max(8, Math.round(size / cell)), step = size / blocks
  useEffect(() => {
    const g = ref.current!.getContext('2d')!
    const sea = [10,12,24], ground = [92,108,232]
    const outline = () => {
      const n = 2 ** z * blocks
      g.fillStyle = `rgb(${sea.join()})`; g.fillRect(0, 0, blocks, blocks)
      g.fillStyle = `rgb(${ground.join()})`
      eachLand((lon, lat) => {
        const a = mercator(lon - 1.5, lat + 1.5), b = mercator(lon + 1.5, lat - 1.5)
        const l = Math.round(a.x * n) - x * blocks, t = Math.round(a.y * n) - y * blocks
        g.fillRect(l, t, Math.max(1, Math.round(b.x * n) - x * blocks - l), Math.max(1, Math.round(b.y * n) - y * blocks - t))
      })
    }
    outline()
  }, [z, x, y, blocks])
  const gap = '#0A0C18'
  return <div style={{ position: 'absolute', left, top, width: size + .5, height: size + .5, pointerEvents: 'none' }}>
    <canvas ref={ref} width={blocks} height={blocks} style={{ width: '100%', height: '100%', display: 'block', imageRendering: 'pixelated' }} />
    <div style={{ position: 'absolute', inset: 0, backgroundImage: `linear-gradient(to right, ${gap} 1px, transparent 1px), linear-gradient(to bottom, ${gap} 1px, transparent 1px)`, backgroundSize: `${step}px ${step}px` }} />
  </div>
}
