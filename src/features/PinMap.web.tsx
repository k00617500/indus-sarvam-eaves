import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { View } from 'react-native'
import { countryAt, pinLabel, roundPin, type Point } from '../core/map'
import { useIsDark, useTheme } from '../design/theme'
import { Button, Note, Row, T } from '../design/ui'
import { MapCredit, PixelTile, tileUrl } from '../motion/PixelTile'
import { watchGps } from '../platform/gps'

const SIZE = 256
const toWorld = (p: Point, z: number) => {
  const n = SIZE * 2 ** z, s = Math.sin((Math.max(-85, Math.min(85, p.lat)) * Math.PI) / 180)
  return { x: ((p.lon + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }
}
const toPoint = (x: number, y: number, z: number): Point => {
  const n = SIZE * 2 ** z
  return { lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI, lon: ((((x / n) % 1) + 1) % 1) * 360 - 180 }
}

/** Live CARTO map on OpenStreetMap data: drag to move, scroll or buttons to zoom, click to pin. */
export function PinMap({ pin, onPin }: { pin?: Point; onPin: (p?: Point) => void }) {
  const c = useTheme()
  const dark = useIsDark()
  const [zoom, setZoom] = useState(2)
  const [center, setCenter] = useState<Point>(pin ?? { lat: 20, lon: 40 })
  const [width, setWidth] = useState(0)
  const [pixels, setPixels] = useState(true)
  const [live, setLive] = useState(false)
  const [fix, setFix] = useState<Point>()
  const [error, setError] = useState('')
  const drag = useRef<{ x: number; y: number; from: { x: number; y: number }; moved: boolean } | null>(null)
  const height = Math.max(240, Math.min(420, width * 0.62))
  useEffect(() => {
    if (!live) return
    let active = true, cancel: (() => void) | undefined, first = true
    const fail = () => { if (active) { setLive(false); setError('Location unavailable. Allow GPS or click the map to drop a pin.') } }
    void watchGps(p => { if (!active) return; setFix(p); if (first) { first = false; setCenter(p); setZoom(13) } }, fail).then(fn => { if (active) cancel = fn; else fn() }, fail)
    return () => { active = false; cancel?.() }
  }, [live])
  const mid = toWorld(center, zoom)
  const left = mid.x - width / 2, top = mid.y - height / 2
  const count = 2 ** zoom
  const tiles: { key: string; wx: number; ty: number; x: number; y: number }[] = []
  if (width) for (let tx = Math.floor(left / SIZE); tx * SIZE < left + width; tx++)
    for (let ty = Math.max(0, Math.floor(top / SIZE)); ty < count && ty * SIZE < top + height; ty++) {
      const wx = ((tx % count) + count) % count
      tiles.push({ key: `${zoom}/${tx}/${ty}`, wx, ty, x: tx * SIZE - left, y: ty * SIZE - top })
    }
  const go = (z: number) => setZoom(Math.max(1, Math.min(18, z)))
  const marker = (p: Point, color: string, label: string) => {
    const w = toWorld(p, zoom)
    return <div aria-label={label} style={{ position: 'absolute', left: w.x - left - 9, top: w.y - top - 9, width: 18, height: 18, borderRadius: 9, background: color, border: '3px solid #fff', boxSizing: 'border-box', pointerEvents: 'none' }} />
  }
  const box: CSSProperties = { position: 'relative', width: '100%', height, borderRadius: 18, overflow: 'hidden', isolation: 'isolate', background: c.soft, cursor: 'grab', touchAction: 'none', userSelect: 'none' }
  return <View style={{ gap: 12 }}>
    <Row style={{ justifyContent: 'space-between' }}>
      <T kind="heading">Live map</T>
      <Button icon={live ? 'square' : 'navigation'} label={live ? 'Stop GPS' : 'Live GPS'} selected={live} onPress={() => { setError(''); setFix(undefined); setLive(!live) }} />
    </Row>
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <div role="application" aria-label="Map. Drag to move, click to pin a place." style={box}
        onWheel={e => go(zoom + (e.deltaY < 0 ? 1 : -1))}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, from: mid, moved: false } }}
        onPointerMove={e => {
          const d = drag.current
          if (!d) return
          const dx = e.clientX - d.x, dy = e.clientY - d.y
          if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true
          if (d.moved) setCenter(toPoint(d.from.x - dx, d.from.y - dy, zoom))
        }}
        onPointerUp={e => {
          const d = drag.current; drag.current = null
          if (!d || d.moved) return
          const r = e.currentTarget.getBoundingClientRect()
          onPin(roundPin(toPoint(left + e.clientX - r.left, top + e.clientY - r.top, zoom)))
        }}>
        {tiles.map(t => pixels
          ? <PixelTile key={t.key} z={zoom} x={t.wx} y={t.ty} left={t.x} top={t.y} size={SIZE} />
          : <img key={t.key} src={tileUrl(dark, true, zoom, t.wx, t.ty)} alt="" draggable={false} style={{ position: 'absolute', left: t.x, top: t.y, width: SIZE, height: SIZE, pointerEvents: 'none' }} />)}
        {pin && marker(pin, '#E8650F', 'Your pin')}
        {fix && marker(fix, '#194FD7', 'Your live position')}
        <MapCredit />
      </div>
    </View>
    <Row>
      <Button label="Zoom in" icon="plus" onPress={() => go(zoom + 1)} />
      <Button label="Zoom out" icon="minus" onPress={() => go(zoom - 1)} />
      <Button icon={pixels ? 'map' : 'grid'} label={pixels ? 'Show street names' : 'Pixel map'} onPress={() => setPixels(!pixels)} />
      <Button label="Keyboard: pin the centre" onPress={() => onPin(roundPin(center))} />
      {fix && <Button icon="map-pin" label="Pin my location" onPress={() => onPin(roundPin(fix))} />}
      {pin && <Button label="Remove pin" onPress={() => onPin()} />}
    </Row>
    {live && <T kind="small">{fix ? 'GPS on · ' + pinLabel(fix) : 'Finding your location…'}</T>}
    {pin && <T kind="strong">Pinned · {countryAt(pin) ?? 'Approximate location'} · {pinLabel(pin)}</T>}
    <Note text={error} bad />
    <T kind="small">Map pictures load from CARTO when this map is open. With Live GPS on, CARTO receives requests for the map squares around you. Your post includes only the pin you choose, rounded to 0.1°.</T>
  </View>
}
