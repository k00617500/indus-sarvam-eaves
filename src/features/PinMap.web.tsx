import type { Map as Engine, Marker } from 'maplibre-gl'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { countryAt, pinLabel, type Point } from '../core/map'
import { useTheme } from '../design/theme'
import { Glyph, type Icon } from '../design/Glyph'
import { Note, T } from '../design/ui'
import { isDemo } from '../platform/demo'
import { loadEngine, loadStreets, offlineStyle } from '../platform/mapStyle'
import { watchGps } from '../platform/gps'
import type { MapPlace, MapProps } from './PinMap'

const SPOT = { home: '⌂', work: '▣', study: '✎', star: '★' }
/** A round picture with a tail, a name under it, and a number when several places share the spot. */
function bubble(p: MapPlace, count: number, chosen: boolean, me = false) {
  const el = document.createElement('button')
  el.type = 'button'; el.className = 'eaves-pin'
  el.dataset.kind = me ? 'me' : count > 1 ? 'many' : p.kind ?? 'city'
  if (chosen) el.dataset.chosen = ''
  el.setAttribute('aria-label', count > 1 ? `${count} places near ${p.label}` : `${p.label}${p.lang ? ', ' + p.lang : ''}`)
  const face = document.createElement('span'); face.className = 'face'
  if (count > 1) face.textContent = String(count)
  else if (p.photo) { const img = new Image(); img.src = p.photo; img.alt = ''; img.draggable = false; face.append(img) }
  else face.textContent = p.icon ? SPOT[p.icon] : p.hello ?? [...p.label][0]?.toUpperCase() ?? ''
  const name = document.createElement('span'); name.className = 'name'; name.textContent = count > 1 ? '' : p.label
  el.append(face, name)
  return el
}

/** Streets from OpenFreeMap, with country shapes stored in the app for when there is no connection. */
export function PinMap({ pin, onPin, places = [], tall, focus, onPlace, onHold, top, card, me }: MapProps) {
  const c = useTheme()
  const { height: screen } = useWindowDimensions()
  const [width, setWidth] = useState(0)
  const wide = width >= 680
  const height = tall ? Math.max(420, Math.min(760, screen - (wide ? 170 : 330))) : 340
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<Engine>(undefined), lib = useRef<Awaited<ReturnType<typeof loadEngine>>>(undefined)
  const pins = useRef(new Map<string, Marker>()), mine = useRef<Marker>(undefined), drop = useRef<Marker>(undefined)
  const [ready, setReady] = useState(false)
  const [streets, setStreets] = useState<'loading' | 'on' | 'off'>('loading')
  const [live, setLive] = useState(false)
  const [fix, setFix] = useState<Point>()
  const [error, setError] = useState('')
  const now = useRef({ places, onPlace, onPin, onHold, pin }); now.current = { places, onPlace, onPin, onHold, pin }
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

  /** Places closer than a thumb become one bubble with a number. */
  const sync = () => {
    const m = map.current, L = lib.current
    if (!m || !L) return
    const size = 512 * 2 ** m.getZoom(), at = (p: Point) => { const q = L.MercatorCoordinate.fromLngLat([p.lon, p.lat]); return { x: q.x * size, y: q.y * size } }
    const groups: { first: MapPlace; all: MapPlace[]; x: number; y: number }[] = []
    for (const p of now.current.places) {
      const q = at(p), near = groups.find(g => Math.abs(g.x - q.x) < 62 && Math.abs(g.y - q.y) < 58)
      if (near) near.all.push(p); else groups.push({ first: p, all: [p], ...q })
    }
    const wanted = new Set<string>()
    for (const g of groups) {
      const on = !!now.current.pin && g.all.some(p => p.lat === now.current.pin!.lat && p.lon === now.current.pin!.lon)
      const key = [g.first.lat, g.first.lon, g.first.label, g.all.length, on].join()
      wanted.add(key)
      if (pins.current.has(key)) continue
      const el = bubble(g.first, g.all.length, on)
      let timer: ReturnType<typeof setTimeout>, held = false
      const hold = () => { held = true; navigator.vibrate?.(12); if (g.all.length === 1) now.current.onHold?.(g.first) }
      el.onpointerdown = () => { held = false; timer = setTimeout(hold, 450) }
      el.onpointerup = el.onpointerleave = el.onpointermove = () => clearTimeout(timer)
      el.oncontextmenu = e => { e.preventDefault(); clearTimeout(timer); hold() }
      el.onclick = e => {
        e.stopPropagation()
        if (held) return
        if (g.all.length > 1) { const b = new L.LngLatBounds(); g.all.forEach(p => b.extend([p.lon, p.lat])); m.fitBounds(b, { padding: 110, maxZoom: 13 }) }
        else if (now.current.onPlace) now.current.onPlace(g.first)
        else now.current.onPin({ lat: g.first.lat, lon: g.first.lon })
      }
      pins.current.set(key, new L.Marker({ element: el, anchor: 'bottom', offset: [0, 8] }).setLngLat([g.first.lon, g.first.lat]).addTo(m))
    }
    for (const [key, marker] of pins.current) if (!wanted.has(key)) { marker.remove(); pins.current.delete(key) }
  }
  useEffect(() => {
    let gone = false, m: Engine | undefined
    void loadEngine().then(L => {
      if (gone || !box.current) return
      lib.current = L
      const start = now.current.pin
      m = map.current = new L.Map({ container: box.current, style: offlineStyle, center: start ? [start.lon, start.lat] : [96, 16], zoom: start ? 13 : 1.6, minZoom: .8, maxZoom: 19, renderWorldCopies: true, attributionControl: false, dragRotate: false, pitchWithRotate: false, cooperativeGestures: false })
      m.touchZoomRotate.disableRotation()
      m.addControl(new L.AttributionControl({ compact: true, customAttribution: '© OpenStreetMap contributors · OpenFreeMap' }), 'bottom-right')
      m.on('load', () => { if (!gone) { setReady(true); sync() } })
      m.on('zoomend', sync); m.on('zoom', () => sync())
      m.on('click', e => { const p = e.lngLat.wrap(); now.current.onPin({ lat: p.lat, lon: p.lng }) })
      if (isDemo) { m.setMaxZoom(6.5); return setStreets('off') }
      void loadStreets().then(style => { if (!gone) { m!.setStyle(style, { diff: false }); setStreets('on') } }, () => { if (gone) return; setStreets('off'); m!.setMaxZoom(6.5) }) // Country shapes have nothing to show closer than this.
    }, e => { if (!gone) { setError((e as Error).message); setStreets('off') } })
    return () => { gone = true; pins.current.forEach(x => x.remove()); pins.current.clear(); mine.current = drop.current = undefined; m?.remove(); map.current = undefined }
  }, [])
  useEffect(() => { if (ready) sync() }, [ready, places, pin])
  useEffect(() => { map.current?.resize() }, [width, height])
  const fly = (p: Point, zoom: number) => { const m = map.current; if (!m) return; const to = { center: [p.lon, p.lat] as [number, number], zoom, padding: wide && card ? { left: 330, top: 0, right: 0, bottom: 0 } : { left: 0, top: 0, right: 0, bottom: 0 } }; if (calm) m.jumpTo(to); else m.flyTo({ ...to, duration: 1400 }) }
  useEffect(() => { if (ready && focus) fly(focus, focus.zoom ?? 13) }, [ready, focus])
  // The spot that was tapped, when it is not one of the places.
  useEffect(() => {
    const m = map.current, L = lib.current
    if (!ready || !m || !L) return
    drop.current?.remove(); drop.current = undefined
    if (pin && !places.some(p => p.lat === pin.lat && p.lon === pin.lon)) drop.current = new L.Marker({ color: '#FF5C7A', scale: 1.15 }).setLngLat([pin.lon, pin.lat]).addTo(m)
  }, [ready, pin, places])
  useEffect(() => {
    const m = map.current, L = lib.current
    if (!ready || !m || !L) return
    if (!fix) { mine.current?.remove(); mine.current = undefined; return }
    mine.current ??= new L.Marker({ element: bubble({ ...fix, label: 'You', photo: me?.photo, hello: me?.name.slice(0, 1).toUpperCase() || undefined }, 1, false, true), anchor: 'bottom', offset: [0, 8] }).setLngLat([fix.lon, fix.lat]).addTo(m)
    mine.current.setLngLat([fix.lon, fix.lat])
  }, [ready, fix])
  useEffect(() => {
    if (!live) return
    let active = true, cancel: (() => void) | undefined, first = true
    const fail = () => { if (active) { setLive(false); setError('Your location is not available. Allow it in your browser, or tap the map to choose a place.') } }
    void watchGps(p => { if (!active) return; setFix(p); if (first) { first = false; fly(p, 15.5) } }, fail).then(fn => { if (active) cancel = fn; else fn() }, fail)
    const stop = () => { if (document.hidden) { setLive(false); setFix(undefined) } }
    document.addEventListener('visibilitychange', stop)
    return () => { active = false; cancel?.(); document.removeEventListener('visibilitychange', stop) }
  }, [live])

  const tool = (icon: Icon, label: string, run: () => void, on = false) => <button key={label} type="button" title={label} aria-label={label} aria-pressed={on || undefined} onClick={run}
    style={{ width: 46, height: 46, display: 'grid', placeItems: 'center', border: 0, borderRadius: 23, background: on ? c.action : '#0E0F13F2', boxShadow: '0 2px 10px #0006', cursor: 'pointer' }}><Glyph name={icon} size={19} color={on ? '#12160A' : c.ink} /></button>
  const over: CSSProperties = { position: 'absolute', zIndex: 3 }
  return <View style={{ gap: 10 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    <div style={{ position: 'relative', height, borderRadius: 16, overflow: 'clip', isolation: 'isolate', background: '#1C3D70' }}>
      <div ref={box} role="application" aria-label="Map. Drag to move, tap to choose a place, plus and minus to zoom." style={{ position: 'absolute', inset: 0 }} />
      {top && <div style={{ ...over, left: 14, top: 14, width: wide ? 330 : 'calc(100% - 88px)' }}>{top}</div>}
      <div style={{ ...over, right: 14, top: 14, display: 'grid', gap: 10 }}>
        {tool('navigation', live ? 'Stop using my location' : 'Use my location', () => { setError(''); setFix(undefined); setLive(!live) }, live)}
        {tool('plus', 'Zoom in', () => map.current?.zoomIn())}{tool('minus', 'Zoom out', () => map.current?.zoomOut())}
        {tool('globe', 'Show the whole world', () => map.current?.easeTo({ center: [60, 18], zoom: 1.2, padding: { left: 0, top: 0, right: 0, bottom: 0 } }))}
      </div>
      {card && <div style={{ ...over, left: wide ? 14 : 8, right: wide ? undefined : 8, bottom: wide ? 14 : 8, width: wide ? 330 : undefined, maxHeight: height - (wide ? 100 : 190), overflow: 'auto', borderRadius: 16 }}>{card}</div>}
      {streets === 'loading' && <div role="status" style={{ ...over, left: '50%', bottom: 16, transform: 'translateX(-50%)', color: '#fff', background: '#0E0F13E0', borderRadius: 8, padding: '6px 12px', font: '14px Urbanist_500Medium, sans-serif' }}>Loading streets…</div>}
    </div>
    {streets === 'off' && !isDemo && <T kind="small">Street detail needs a connection. This is the map stored in the app.</T>}
    {live && !fix && <T kind="small">Finding your location…</T>}
    {pin && !card && <T kind="small">Pinned in {countryAt(pin) ?? 'open water'} · {pinLabel(pin)}</T>}
    <Note text={error} bad />
  </View>
}
