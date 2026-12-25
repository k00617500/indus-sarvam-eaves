import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { View } from 'react-native'
import { countryAt, pinLabel, type Point } from '../core/map'
import { useTheme } from '../design/theme'
import { Glyph, type Icon } from '../design/Glyph'
import { Note, T } from '../design/ui'
import { isDemo } from '../platform/demo'
import { PixelTile } from '../motion/PixelTile'
import { watchGps } from '../platform/gps'
import type { MapPlace } from './PinMap'

const SIZE = 256
/** The built-in outline has no detail past this. */
const MOST = isDemo ? 5 : 18
const toWorld = (p: Point, z: number) => {
  const n = SIZE * 2 ** z, s = Math.sin((Math.max(-85, Math.min(85, p.lat)) * Math.PI) / 180)
  return { x: ((p.lon + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }
}
const toPoint = (x: number, y: number, z: number): Point => {
  const n = SIZE * 2 ** z
  return { lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI, lon: ((((x / n) % 1) + 1) % 1) * 360 - 180 }
}

/** A pixel map that works offline, and street detail from OpenStreetMap when you zoom in. Drag, scroll, pinch or use the buttons. */
export function PinMap({ pin, onPin, places = [], tall, focus, onPlace, onHold, top: over, card }: {
  pin?: Point; onPin: (p?: Point) => void; places?: MapPlace[]; tall?: boolean; /** Moves the map here when it changes. */ focus?: Point & { zoom?: number }; onPlace?: (p: MapPlace) => void; onHold?: (p: MapPlace) => void; /** Sits on the top left, such as a search box. */ top?: ReactNode; /** Sits on the bottom left, about the chosen place. */ card?: ReactNode
}) {
  const c = useTheme()
  const [width, setWidth] = useState(0)
  const height = Math.max(tall ? 440 : 320, Math.min(tall ? 620 : 440, width * .58))
  // One world must cover the frame, so it never repeats sideways or leaves an empty strip.
  const least = Math.max(1, Math.ceil(Math.log2(Math.max(width, height) / SIZE)))
  const [wish, setZoom] = useState(pin && !isDemo ? 12 : 1)
  const zoom = Math.max(least, Math.min(MOST, wish))
  const [middle, setCenter] = useState<Point>(pin ?? { lat: 18, lon: 60 })
  const [streets, setStreets] = useState(!!pin && !isDemo)
  const [live, setLive] = useState(false)
  const [fix, setFix] = useState<Point>()
  const [error, setError] = useState('')
  const drag = useRef<{ x: number; y: number; from: { x: number; y: number }; moved: boolean } | null>(null)
  const world = SIZE * 2 ** zoom, raw = toWorld(middle, zoom)
  const mid = { x: raw.x, y: Math.max(height / 2, Math.min(world - height / 2, raw.y)) }
  const left = mid.x - width / 2, top = mid.y - height / 2
  const center = toPoint(mid.x, mid.y, zoom)
  const go = (z: number) => { const to = Math.max(least, Math.min(MOST, z)); setZoom(to); if (!isDemo) setStreets(to > 5) }
  useEffect(() => { if (focus) { setCenter(focus); go(focus.zoom ?? 12) } }, [focus])
  useEffect(() => {
    if (!live) return
    let active = true, cancel: (() => void) | undefined, first = true
    const fail = () => { if (active) { setLive(false); setError('Your location is not available. Allow it in your browser, or tap the map to drop a pin.') } }
    void watchGps(p => { if (!active) return; setFix(p); if (first) { first = false; setCenter(p); go(15) } }, fail).then(fn => { if (active) cancel = fn; else fn() }, fail)
    const stop = () => { if (document.hidden) { setLive(false); setFix(undefined) } }
    document.addEventListener('visibilitychange', stop)
    return () => { active = false; cancel?.(); document.removeEventListener('visibilitychange', stop) }
  }, [live])
  const count = 2 ** zoom, tiles: { key: string; wx: number; ty: number; x: number; y: number }[] = []
  if (width) for (let tx = Math.floor(left / SIZE); tx * SIZE < left + width; tx++)
    for (let ty = Math.max(0, Math.floor(top / SIZE)); ty < count && ty * SIZE < top + height; ty++)
      tiles.push({ key: `${zoom}/${tx}/${ty}`, wx: ((tx % count) + count) % count, ty, x: tx * SIZE - left, y: ty * SIZE - top })
  /** On screen, taking the short way round the world. */
  const spot = (p: Point) => { const w = toWorld(p, zoom); let x = w.x - left; if (x < 0) x += world; else if (x > world) x -= world; return { x, y: w.y - top } }

  const fingers = useRef(new Map<number, { x: number; y: number }>()), spread = useRef(0), pulled = useRef(0)
  const gap = () => { const [a, b] = [...fingers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  const board = useRef<HTMLDivElement>(null)
  // The wheel zooms toward the pointer. React's own wheel handler cannot stop the page from scrolling too.
  const wheel = useRef<(e: WheelEvent) => void>(() => {})
  wheel.current = e => {
    if ((e.target as Element).closest('[data-over]')) return
    e.preventDefault()
    if (drag.current) return
    pulled.current += e.deltaY
    if (Math.abs(pulled.current) < 60) return
    const z = Math.max(least, Math.min(MOST, zoom + (pulled.current < 0 ? 1 : -1))), k = 2 ** (z - zoom)
    pulled.current = 0
    const r = board.current!.getBoundingClientRect(), px = e.clientX - r.left - width / 2, py = e.clientY - r.top - height / 2
    setCenter(toPoint((mid.x + px) * k - px, (mid.y + py) * k - py, z)); go(z)
  }
  useEffect(() => {
    const el = board.current!, on = (e: WheelEvent) => wheel.current(e)
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, [])
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined), held = useRef(false)
  const labels: { x: number; y: number }[] = []
  const dot = (p: Point, color: string, label: string) => { const s = spot(p); return <div role="img" aria-label={label} style={{ position: 'absolute', left: s.x - 9, top: s.y - 9, width: 18, height: 18, borderRadius: 9, background: color, border: '3px solid #0B0C10', boxShadow: '0 0 0 2px #fff', boxSizing: 'border-box', pointerEvents: 'none' }} /> }
  const tool = (icon: Icon, label: string, run: () => void, on = false, off = false) => <button key={label} type="button" title={label} aria-label={label} aria-pressed={on || undefined} disabled={off} onClick={run}
    style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', border: 0, borderBottom: `1px solid ${c.line}`, background: on ? c.action : 'transparent', color: c.ink, cursor: 'pointer', opacity: off ? .35 : 1 }}><Glyph name={icon} size={18} color={on ? '#12160A' : c.ink} /></button>
  const hush = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onPointerUp: (e: React.PointerEvent) => e.stopPropagation(), 'data-over': '' }
  const wide = width >= 640
  const frame: CSSProperties = { position: 'relative', width: '100%', height, borderRadius: 14, overflow: 'clip', isolation: 'isolate', background: '#0A0C18', cursor: 'grab', touchAction: 'none', userSelect: 'none' }
  return <View style={{ gap: 10 }}>
    {!wide && over}
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <div role="application" aria-label="Map. Drag to move, tap to pin a place, arrow keys to move." tabIndex={0} style={frame} ref={board}
        onKeyDown={e => {
          if (e.target !== e.currentTarget) return
          const by = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[e.key]
          if (by) { e.preventDefault(); setCenter(toPoint(mid.x + by[0]!, mid.y + by[1]!, zoom)) } else if (e.key === '+' || e.key === '=') go(zoom + 1); else if (e.key === '-') go(zoom - 1); else if (e.key === 'Enter') onPin(center)
        }}
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId)
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          if (fingers.current.size > 1) { spread.current = gap(); if (drag.current) drag.current.moved = true; return }
          drag.current = { x: e.clientX, y: e.clientY, from: mid, moved: false }
        }}
        onPointerMove={e => {
          if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          if (fingers.current.size > 1) {
            const now = gap()
            if (now > spread.current * 1.4 || now < spread.current / 1.4) { const up = now > spread.current; go(zoom + (up ? 1 : -1)); spread.current *= up ? 2 : .5 }
            return
          }
          const d = drag.current
          if (!d) return
          const dx = e.clientX - d.x, dy = e.clientY - d.y
          if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true
          if (d.moved) setCenter(toPoint(d.from.x - dx, d.from.y - dy, zoom))
        }}
        onPointerCancel={e => { fingers.current.delete(e.pointerId); drag.current = null }}
        onPointerUp={e => {
          fingers.current.delete(e.pointerId)
          const rest = [...fingers.current.values()][0]
          if (rest) { drag.current = { ...rest, from: mid, moved: true }; return }
          const d = drag.current; drag.current = null
          if (!d || d.moved) return
          const r = e.currentTarget.getBoundingClientRect()
          onPin(toPoint(left + e.clientX - r.left, top + e.clientY - r.top, zoom))
        }}>
        {tiles.map(t => !streets
          ? <PixelTile key={t.key} z={zoom} x={t.wx} y={t.ty} left={t.x} top={t.y} size={SIZE} />
          : <img key={t.key} src={`https://tile.openstreetmap.org/${zoom}/${t.wx}/${t.ty}.png`} onError={e => { e.currentTarget.style.visibility = 'hidden'; setError('Some street pictures did not load. Check your connection, or zoom out for the offline map.') }} alt="" draggable={false} referrerPolicy="strict-origin-when-cross-origin" style={{ position: 'absolute', left: Math.round(t.x), top: Math.round(t.y), width: SIZE, height: SIZE, filter: 'invert(1) hue-rotate(180deg) saturate(.6) brightness(1.2)', pointerEvents: 'none' }} />)}
        {places.map((p, i) => {
          const { x, y } = spot(p)
          if (x < 6 || x > width - 6 || y < 6 || y > height - 6) return null
          const crowded = labels.some(a => Math.abs(a.x - x) < 98 && Math.abs(a.y - y) < 26)
          if (!crowded) labels.push({ x, y })
          return <button key={i} type="button" aria-label={`${p.label}${p.lang ? ', ' + p.lang : ''}`} {...hush}
            onPointerDown={e => { e.stopPropagation(); held.current = false; hold.current = setTimeout(() => { held.current = true; navigator.vibrate?.(12); onHold?.(p) }, 450) }}
            onPointerUp={e => { e.stopPropagation(); clearTimeout(hold.current) }} onPointerLeave={() => clearTimeout(hold.current)}
            onContextMenu={e => { e.preventDefault(); clearTimeout(hold.current); held.current = true; onHold?.(p) }}
            onClick={() => { if (held.current) return void (held.current = false)
              // Pins that sit on top of each other are pulled apart first.
              if (zoom < 9 && places.some((o, k) => { const q = spot(o); return k !== i && Math.hypot(q.x - x, q.y - y) < 14 })) { setCenter(p); return go(zoom + 3) }
              if (onPlace) onPlace(p); else onPin({ lat: p.lat, lon: p.lon }) }}
            style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', padding: 0, width: 32, height: 32, background: 'transparent', border: 0, cursor: 'pointer' }}>
            <span style={{ display: 'block', margin: 'auto', width: 11, height: 11, borderRadius: 6, background: p.saved ? '#75EEFF' : '#DFFA56', boxShadow: '0 0 0 3px #0B0C10CC' }} />
            {!crowded && zoom < 11 && <span style={{ position: 'absolute', left: 24, top: 6, background: '#070912DC', color: '#fff', padding: '3px 6px', borderRadius: 4, font: '12px Urbanist_500Medium, sans-serif', whiteSpace: 'nowrap', textAlign: 'left' }}>{p.label}{p.lang && zoom > 2 ? <span style={{ color: '#C6C6D6' }}> · {p.lang}</span> : null}</span>}
          </button>
        })}
        {pin && dot(pin, '#FF8A73', 'Your pin')}
        {fix && dot(fix, '#3D7BFF', 'You are here')}
        {wide && over && <div {...hush} style={{ position: 'absolute', left: 14, top: 14, width: 320, cursor: 'default' }}>{over}</div>}
        <div {...hush} style={{ position: 'absolute', right: 14, top: 14, borderRadius: 10, overflow: 'hidden', background: c.card, border: `1px solid ${c.line}` }}>
          {tool('plus', 'Zoom in', () => go(zoom + 1), false, zoom >= MOST)}{tool('minus', 'Zoom out', () => go(zoom - 1), false, zoom <= least)}
          {tool('navigation', live ? 'Stop using my location' : 'Use my location', () => { setError(''); setFix(undefined); setLive(!live) }, live)}
          {!isDemo && tool(streets ? 'grid' : 'map', streets ? 'Offline pixel map' : 'Street map', () => { setError(''); if (streets) { setStreets(false); setZoom(4) } else { setStreets(true); setZoom(z => Math.max(z, 6)) } })}
        </div>
        {wide && card && <div {...hush} style={{ position: 'absolute', left: 14, bottom: 14, width: 320, maxHeight: height - 110, overflow: 'auto', cursor: 'default' }}>{card}</div>}
        {streets && <a {...hush} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" style={{ position: 'absolute', bottom: 0, right: 0, background: '#0B0C10D9', padding: '3px 6px', color: 'white', font: '12px system-ui' }}>© OpenStreetMap contributors</a>}
      </div>
    </View>
    {!wide && card}
    {live && <T kind="small">{fix ? 'Using your location · ' + pinLabel(fix) : 'Finding your location…'}</T>}
    {pin && !card && <T kind="small">Pinned in {countryAt(pin) ?? 'open water'} · {pinLabel(pin)}</T>}
    <Note text={error} bad />
  </View>
}
