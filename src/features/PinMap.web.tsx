import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { View } from 'react-native'
import { countryAt, pinLabel, type Point } from '../core/map'
import { useTheme } from '../design/theme'
import { Button, Note, Row, T } from '../design/ui'
import { isDemo } from '../platform/demo'
import { PixelTile } from '../motion/PixelTile'
import { watchGps } from '../platform/gps'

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

/** Live street map on OpenStreetMap data: drag to move, scroll or buttons to zoom, click to pin. */
export function PinMap({ pin, onPin, places=[] }: { pin?: Point; places?:(Point & {label:string;saved:boolean})[]; onPin: (p?: Point) => void }) {
  const c = useTheme()

  const [zoom, setZoom] = useState(pin && !isDemo ? 12 : 2)
  const [center, setCenter] = useState<Point>(pin ?? { lat: 18, lon: 14 })
  const [width, setWidth] = useState(0)
  const [pixels, setPixels] = useState(!pin || isDemo)
  const [live, setLive] = useState(false)
  const [fix, setFix] = useState<Point>()
  const [error, setError] = useState('')
  const drag = useRef<{ x: number; y: number; from: { x: number; y: number }; moved: boolean } | null>(null)
  const height = Math.max(312, Math.min(505, width * 0.6))
  useEffect(() => {
    if (!live) return
    let active = true, cancel: (() => void) | undefined, first = true
    const fail = () => { if (active) { setLive(false); setError('Location unavailable. Allow GPS or click the map to drop a pin.') } }
    void watchGps(p => { if (!active) return; setFix(p); if (first) { first = false; setCenter(p); go(15) } }, fail).then(fn => { if (active) cancel = fn; else fn() }, fail)
    const stop=()=>{if(document.hidden){setLive(false);setFix(undefined)}}
    document.addEventListener('visibilitychange',stop)
    return () => { active = false; cancel?.();document.removeEventListener('visibilitychange',stop) }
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
  const go = (z: number) => { if(z>5 && !isDemo) setPixels(false)
    setZoom(Math.max(1, Math.min(MOST, z))) }
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const spread = useRef(0)
  const gap = () => { const [a, b] = [...fingers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  // The wheel zooms toward the pointer. React's own wheel handler cannot stop the page from scrolling too.
  const board = useRef<HTMLDivElement>(null)
  const wheel = useRef<(e: WheelEvent) => void>(() => {})
  const pulled = useRef(0)
  wheel.current = e => {
    e.preventDefault()
    if (drag.current) return
    pulled.current += e.deltaY
    if (Math.abs(pulled.current) < 60) return
    const z = Math.max(1, Math.min(MOST, zoom + (pulled.current < 0 ? 1 : -1))), k = 2 ** (z - zoom)
    pulled.current = 0
    const r = board.current!.getBoundingClientRect(), px = e.clientX - r.left - width / 2, py = e.clientY - r.top - height / 2
    setCenter(toPoint((mid.x + px) * k - px, (mid.y + py) * k - py, z)); go(z)
  }
  useEffect(() => {
    const el = board.current!, on = (e: WheelEvent) => wheel.current(e)
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, [])
  const labels: {x:number;y:number}[]=[]
  const marker = (p: Point, color: string, label: string) => {
    const w = toWorld(p, zoom)
    return <div aria-label={label} style={{ position: 'absolute', left: w.x - left - 9, top: w.y - top - 9, width: 18, height: 18, borderRadius: 9, background: color, border: '3px solid #131729', boxShadow:'0 0 0 2px #fff, 0 0 0 10px #ffffff36', boxSizing: 'border-box', pointerEvents: 'none' }} />
  }
  const box: CSSProperties = { position: 'relative', width: '100%', height, borderRadius: 18, overflow: 'hidden', isolation: 'isolate', background: c.soft, cursor: 'grab', touchAction: 'none', userSelect: 'none' }
  return <View style={{ gap: 12 }}>
    <Row style={{ justifyContent: 'space-between' }}>
      <T kind="heading">Tap to drop a pin</T>
      <Button icon={live ? 'square' : 'navigation'} label={live ? 'Stop GPS' : 'Live GPS'} selected={live} onPress={() => { setError(''); setFix(undefined); setLive(!live) }} />
    </Row>
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <div role="application" aria-label="Map. Drag to move, click to pin a place." style={box}
        ref={board}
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
        {tiles.map(t => pixels
          ? <PixelTile key={t.key} z={zoom} x={t.wx} y={t.ty} left={t.x} top={t.y} size={SIZE} />
          : <img key={t.key} src={'https://tile.openstreetmap.org/'+zoom+'/'+t.wx+'/'+t.ty+'.png'} onError={()=>{setError('Street map unavailable. Showing the offline map.');setPixels(true);go(4)}} alt="" draggable={false} referrerPolicy="strict-origin-when-cross-origin" style={{ position: 'absolute', left: Math.round(t.x), top: Math.round(t.y), width: SIZE, height: SIZE, filter: 'invert(1) hue-rotate(180deg) saturate(.6) brightness(1.25)', pointerEvents: 'none' }} />)}
        {places.map((point,i)=>{
          const w=toWorld(point,zoom),x=w.x-left,y=w.y-top
          if(x<6 || x>width-6 || y<6 || y>height-6)return null
          const crowded=labels.some(a=>Math.abs(a.x-x)<98 && Math.abs(a.y-y)<29)
          if(!crowded)labels.push({x,y})
          return <button key={i} type="button" title={point.label} aria-label={'Go to '+point.label}
            onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}
            onClick={()=>{const p={lat:point.lat,lon:point.lon};setCenter(p);onPin(p);go(14)}}
            style={{position:'absolute',left:x,top:y,transform:'translate(-50%,-50%)',padding:0,width:23,height:23,background:'transparent',border:0,cursor:'pointer'}}>
            <span style={{display:'block',margin:'auto',width:10,height:10,borderRadius:6,background:point.saved?'#75eeff':'#dffa56',boxShadow:'0 0 0 3px #131626b3'}}/>
            {!crowded && zoom<11 && <span style={{position:'absolute',left:18,top:2,background:'#070912dc',color:'#fff',padding:'3px 6px',borderRadius:4,font:'12px Urbanist_500Medium, sans-serif',whiteSpace:'nowrap'}}>{point.label}</span>}
          </button>
        })}
        {pin && marker(pin, '#DFFA56', 'Your pin')}
        {fix && marker(fix, '#194FD7', 'Your live position')}
        {!pixels && <a onPointerDown={e=>e.stopPropagation()} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" style={{position:'absolute',bottom:4,right:4,background:'#101220',padding:4,color:'white',font:'12px system-ui'}}>© OpenStreetMap contributors</a>}
      </div>
    </View>
    <Row>
      <Button label="Zoom in" icon="plus" onPress={() => go(zoom + 1)} />
      <Button label="Zoom out" icon="minus" onPress={() => go(zoom - 1)} />
      {!isDemo && <Button icon={pixels ? 'map' : 'grid'} label={pixels ? 'Show street names' : 'Pixel map'} onPress={() => {setError(""); if(!pixels)go(Math.min(zoom,5));else if(pin){setCenter(pin);go(15)}setPixels(!pixels)}} />}
      <Button label="Pin center" onPress={() => onPin(center)} />
      {fix && <Button icon="map-pin" label="Pin my location" onPress={() => onPin(fix)} />}
      {pin && <Button label="Remove pin" onPress={() => onPin()} />}
    </Row>
    {live && <T kind="small">{fix ? 'GPS on · ' + pinLabel(fix) : 'Finding your location…'}</T>}
    {pin && <T kind="strong">Pinned · {countryAt(pin) ?? 'Approximate location'} · {pin.lat.toFixed(5)+'°, '+pin.lon.toFixed(5)+'°'}</T>}
    <Note text={error} bad />
    <T kind="small">Street view, GPS and zooming past level 5 load the visible area from OpenStreetMap. Only an approximate location goes into a journal post.</T>
  </View>
}
