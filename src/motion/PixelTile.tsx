import { useEffect, useRef } from 'react'
import { useIsDark } from '../design/theme'

/** Where a place falls on a square web map, from 0 to 1 on both axes. */
export const mercator = (lon: number, lat: number) => {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180)
  return { x: (lon + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) }
}
export const tileUrl = (dark: boolean, labels: boolean, z: number, x: number, y: number) =>
  `https://${'abcd'[(x + y) % 4]}.basemaps.cartocdn.com/${dark ? 'dark' : 'light'}_${labels ? 'all' : 'nolabels'}/${z}/${x}/${y}@2x.png`

/** One CARTO map square, averaged down to a grid of blocks. */
export function PixelTile({ z, x, y, left, top, size, cell = 8, onFail }: { z: number; x: number; y: number; left: number; top: number; size: number; cell?: number; onFail?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const dark = useIsDark()
  const blocks = Math.max(8, Math.round(size / cell)), step = size / blocks
  useEffect(() => {
    let live = true
    const picture = new Image()
    picture.crossOrigin = 'anonymous'
    picture.onload = () => {
      const g = ref.current?.getContext('2d')
      if (!live || !g) return
      g.imageSmoothingQuality = 'high'
      g.drawImage(picture, 0, 0, blocks, blocks)
      // CARTO draws water lighter than land on its dark map and darker on its light one. Recolour by that brightness.
      const [water, land, sea, ground] = dark ? [38, 9, [10, 12, 24], [92, 108, 232]] as const : [216, 250, [241, 244, 252], [128, 146, 236]] as const
      const px = g.getImageData(0, 0, blocks, blocks)
      for (let i = 0; i < px.data.length; i += 4) {
        const t = Math.max(0, Math.min(1, ((px.data[i]! + px.data[i + 1]! + px.data[i + 2]!) / 3 - water) / (land - water)))
        for (let k = 0; k < 3; k++) px.data[i + k] = sea[k]! + (ground[k]! - sea[k]!) * t
      }
      g.putImageData(px, 0, 0)
    }
    picture.onerror = () => { if (live) onFail?.() }
    picture.src = tileUrl(dark, false, z, x, y)
    return () => { live = false }
  }, [z, x, y, dark, blocks])
  const gap = dark ? '#0A0C18' : '#F1F4FC'
  return <div style={{ position: 'absolute', left, top, width: size + .5, height: size + .5, pointerEvents: 'none' }}>
    <canvas ref={ref} width={blocks} height={blocks} style={{ width: '100%', height: '100%', display: 'block', imageRendering: 'pixelated' }} />
    <div style={{ position: 'absolute', inset: 0, backgroundImage: `linear-gradient(to right, ${gap} 1px, transparent 1px), linear-gradient(to bottom, ${gap} 1px, transparent 1px)`, backgroundSize: `${step}px ${step}px` }} />
  </div>
}
export function MapCredit() {
  const dark = useIsDark()
  return <div style={{ position: 'absolute', right: 6, bottom: 4, font: '10px system-ui', color: dark ? '#ddd' : '#333', background: dark ? '#0009' : '#fff9', padding: '1px 6px', borderRadius: 6 }}>© OpenStreetMap contributors © CARTO</div>
}
