import type { Map as Engine, Marker } from 'maplibre-gl'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { countryAt, pinLabel, type Point } from '../core/map'
import { useTheme } from '../design/theme'
import { Glyph, type Icon } from '../design/Glyph'
import { Button, Note, Row, T } from '../design/ui'
import { isDemo } from '../platform/demo'
import { loadEngine, streetMap, pixelStyle, offlineStyle } from '../platform/mapStyle'
import { gpsState, watchGps } from '../platform/gps'
import type { MapPlace, MapProps } from './PinMap'


const SPOT = { home: '⌂', work: '▣', study: '✎', star: '★' }
/** A round picture with a tail, a name under it, and a number when several places share the spot. */
function bubble(p: MapPlace, count: number, chosen: boolean, me = false) {
  const el = document.createElement('button')
  el.type = 'button'; el.className = 'eaves-pin'
  // A city is a dot until the pointer comes near it, so the map stays easy to read.
  if (!me && !chosen && count === 1 && (p.kind ?? 'city') === 'city') el.dataset.quiet = ''
  el.dataset.kind = me ? 'me' : count > 1 ? 'many' : p.kind ?? 'city'
  if (chosen) el.dataset.chosen = ''
  if (me) for (let i = 0; i < 4; i++) { const ring = document.createElement('i'); ring.className = 'wave'; ring.style.animationDelay = `${i * .8}s`; el.append(ring) }
  el.setAttribute('aria-label', count > 1 ? `${count} places near ${p.label}` : `${p.label}${p.lang ? ', ' + p.lang : ''}`)
  const face = document.createElement('span'); face.className = 'face'
  if (count > 1) face.textContent = String(count)
  else if (p.photo) { const img = new Image(); img.src = p.photo; img.alt = ''; img.draggable = false; face.append(img) }
  else face.textContent = p.icon ? SPOT[p.icon] : p.hello ?? [...p.label][0]?.toUpperCase() ?? ''
  const name = document.createElement('span'); name.className = 'name'; name.textContent = count > 1 ? '' : p.label
  el.append(face, name)
  return el
}

/** Streets from CARTO, with country shapes stored in the app for when there is no connection. */
export function PinMap({ streetStyle = 'dark', pin, onPin, places = [], tall, focus, onPlace, onHold, top, card, me, onLocate }: MapProps) {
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
  const [style, setStyle] = useState(streetStyle)
  const [pixels, setPixels] = useState(false)
  const [live, setLive] = useState(false)
  const [fix, setFix] = useState<Point & { metres: number }>()
  const [ask, setAsk] = useState(false)
  const [error, setError] = useState('')
  const now = useRef({ places, onPlace, onPin, onHold, pin }); now.current = { places, onPlace, onPin, onHold, pin }
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

  /** Places closer than a thumb become one bubble with a number. */
  const sync = () => {
    const m = map.current, L = lib.current
    if (!m || !L) return
    const size = 512 * 2 ** m.getZoom(), at = (p: Point) => { const q = L.MercatorCoordinate.fromLngLat([p.lon, p.lat]); return { x: q.x * size, y: q.y * size } }
    const groups: { first: MapPlace; all: MapPlace[]; x: number; y: number }[] = [], view = m.getBounds(), pad = 1.2 * (view.getNorth() - view.getSouth()) / 4, chosen = now.current.pin
    for (const p of now.current.places) {
      const city = p.kind === 'city' && !(chosen && p.lat === chosen.lat && p.lon === chosen.lon)
      // There are many cities, so only those on screen are drawn, and near each other only the biggest. Zooming in shows the rest.
      if (city && (p.lat < view.getSouth() - pad || p.lat > view.getNorth() + pad || p.lon < view.getWest() - pad * 2 || p.lon > view.getEast() + pad * 2)) continue
      const q = at(p)
      if (city) { if (!groups.some(g => Math.abs(g.x - q.x) < 86 && Math.abs(g.y - q.y) < 74)) groups.push({ first: p, all: [p], ...q }); continue }
      const near = groups.find(g => Math.abs(g.x - q.x) < 62 && Math.abs(g.y - q.y) < 58)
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
      m = map.current = new L.Map({ container: box.current, style: offlineStyle, center: start ? [start.lon, start.lat] : [96, 16], zoom: start ? 13 : 1.6, minZoom: .8, maxZoom: 19, renderWorldCopies: false, attributionControl: false, dragRotate: false, pitchWithRotate: false, cooperativeGestures: false })
      m.touchZoomRotate.disableRotation()
      m.addControl(new L.AttributionControl({ compact: true, customAttribution: '© OpenStreetMap contributors · CARTO' }), 'bottom-right')
      m.on('load', () => { if (!gone) { setReady(true); sync() } })
      m.on('moveend', sync); m.on('zoomend', sync)
      // Pointing at a region shows the names there.
      const reveal = (at?: { x: number; y: number }) => pins.current.forEach(marker => {
        const q = at && m!.project(marker.getLngLat())
        marker.getElement().toggleAttribute('data-near', !!q && Math.hypot(q.x - at.x, q.y - at.y) < 120)
      })
      m.on('mousemove', e => reveal(e.point)); m.on('mouseout', () => reveal())
      // The world is never narrower than the map, so no empty band shows beside it.
      const fill = () => m!.setMinZoom(Math.min(m!.getMaxZoom(), Math.max(.8, Math.log2(m!.getContainer().clientWidth / 512))))
      m.on('resize', fill); fill()
      m.on('click', e => { const p = e.lngLat.wrap(); now.current.onPin({ lat: p.lat, lon: p.lng }) })
      if (isDemo) { m.setMaxZoom(6.5); return setStreets('off') }
    }, e => { if (!gone) { setError((e as Error).message); setStreets('off') } })
    return () => { gone = true; pins.current.forEach(x => x.remove()); pins.current.clear(); mine.current = drop.current = undefined; m?.remove(); map.current = undefined }
  }, [])
  useEffect(()=>{
    const m=map.current
    if (!ready || !m || isDemo) return
    if (pixels) {
      m.setMaxZoom(4); m.setStyle(pixelStyle(),{diff:false}); setStreets('on')
      return
    }
    m.setMaxZoom(19)
    setStreets('loading')
    let failed=false
    const fail=()=>{
      if(failed)return
      failed=true
      m.setStyle(offlineStyle,{diff:false}); m.setMaxZoom(6.5); setStreets('off')
    }
    const done=()=>{ if (!failed) setStreets('on') }
    m.on('error',fail); m.on('idle',done)
    m.setStyle(streetMap(style),{diff:false})
    return ()=>{m.off('error',fail);m.off('idle',done)}
  },[ready,pixels,style])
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
    mine.current?.remove()
    mine.current = new L.Marker({ element: bubble({ ...fix, label: 'You', photo: me?.photo, hello: ' ' }, 1, false, true), anchor: 'center' }).setLngLat([fix.lon, fix.lat]).addTo(m)
    mine.current.setLngLat([fix.lon, fix.lat])
  }, [ready, fix, me?.photo])
  useEffect(() => {
    if (!live) return
    let active = true, cancel: (() => void) | undefined, first = true
    const fail = () => { if (active) { setLive(false); setError('Your location is not available. Allow it in your browser, or tap the map to choose a place.') } }
    void watchGps((p, metres) => { if (!active) return; setFix({ ...p, metres }); if (first) { first = false; fly(p, 15.5); onLocate?.(p) } }, fail).then(fn => { if (active) cancel = fn; else fn() }, fail)
    return () => { active = false; cancel?.() }
  }, [live])
  // Asked once. After that the map finds the person by itself, and stops when the page is left or hidden.
  useEffect(() => {
    if (!tall || isDemo) return
    let here = true
    const start = () => void gpsState().then(s => { if (!here || document.hidden || localStorage.getItem('eaves-location') === 'no') return; if (s === 'granted') setLive(true); else if (s === 'ask') setAsk(true) })
    const seen = () => { if (document.hidden) setLive(false); else start() }
    start(); document.addEventListener('visibilitychange', seen)
    return () => { here = false; document.removeEventListener('visibilitychange', seen) }
  }, [])
  const answer = (yes: boolean) => { setAsk(false); localStorage.setItem('eaves-location', yes ? 'yes' : 'no'); if (yes) { setError(''); setLive(true) } }

  const tool = (icon: Icon, label: string, run: () => void, on = false) => <button key={label} type="button" title={label} aria-label={label} aria-pressed={on || undefined} onClick={run}
    style={{ width: 46, height: 46, display: 'grid', placeItems: 'center', border: 0, borderRadius: 23, background: on ? c.action : '#0E0F13F2', boxShadow: '0 2px 10px #0006', cursor: 'pointer' }}><Glyph name={icon} size={19} color={on ? '#12160A' : c.ink} /></button>
  const over: CSSProperties = { position: 'absolute', zIndex: 3 }
  return <View style={{ gap: 10 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    <div style={{ position: 'relative', height, borderRadius: 16, overflow: 'clip', isolation: 'isolate', background: '#0C202B' }}>
      <div ref={box} role="application" aria-label="Map. Drag to move, tap to choose a place, plus and minus to zoom." style={{ position: 'absolute', inset: 0 }} />
      {top && <div style={{ ...over, left: 14, top: 14, width: wide ? 330 : 'calc(100% - 88px)' }}>{top}</div>}
      <div style={{ ...over, right: 14, top: 14, display: 'grid', gap: 10 }}>
        {tool('navigation', live ? 'Go to where I am' : 'Use my location', () => { setError(''); setAsk(false); if (live && fix) fly(fix, 16); else { localStorage.setItem('eaves-location', 'yes'); setLive(true) } }, live)}
        {live && tool('eye-off', 'Stop using my location', () => { setLive(false); setFix(undefined); localStorage.setItem('eaves-location', 'no') })}
        {tool('plus', 'Zoom in', () => map.current?.zoomIn())}{tool('minus', 'Zoom out', () => map.current?.zoomOut())}
        {tool('globe', 'Show the whole world', () => map.current?.easeTo({ center: [60, 18], zoom: 1.2, padding: { left: 0, top: 0, right: 0, bottom: 0 } }))}
      </div>
      {card && <div style={{ ...over, left: wide ? 14 : 8, right: wide ? undefined : 8, bottom: wide ? 14 : 8, width: wide ? 330 : undefined, maxHeight: height - (wide ? 100 : 190), overflow: 'auto', borderRadius: 16 }}>{card}</div>}
      {ask && !card && <div role="dialog" aria-label="Use your location?" style={{ ...over, left: 14, right: 14, bottom: 34, maxWidth: 380, margin: '0 auto', background: '#0E0F13F5', border: '1px solid #FFFFFF2E', borderRadius: 18, padding: 18, display: 'grid', gap: 10 }}>
        <T kind="heading">Show where you are?</T><T kind="small">Your position stays on this device. Eaves requests street tiles from CARTO for the area on screen. Allow it once and the map finds you each time you open it.</T>
        <Row><Button kind="primary" icon="navigation" label="Allow" onPress={() => answer(true)} /><Button label="Not now" onPress={() => answer(false)} /></Row></div>}
      {streets === 'loading' && <div className="ember" role="status" style={{ ...over, left: '50%', bottom: 16, transform: 'translateX(-50%)', color: '#fff', background: '#0E0F13E0', borderRadius: 8, padding: '6px 12px', font: '14px Urbanist_500Medium, sans-serif' }}>Loading streets…</div>}
    </div>
    <Row style={{justifyContent:'center'}}>
      {tool(style==='dark'?'sun':'moon',style==='dark'?'CARTO light':'CARTO dark',()=>{setStyle(style==='dark'?'light':'dark');setPixels(false)})}
      {tool('grid','Pixel map',()=>{if(!pixels) map.current?.jumpTo({center:[0,20],zoom:Math.log2(Math.max(width,512)/512)}); setPixels(!pixels)},pixels)}
      {tool('crosshair','Pin center',()=>{const p=map.current?.getCenter();if(p)onPin({lat:p.lat,lon:p.lng})})}
      {tool('trash-2','Remove pin',()=>onPin(undefined))}
    </Row>
    {streets === 'off' && !isDemo && <T kind="small">Street detail needs a connection. This is the map stored in the app.</T>}
    {live && fix && <T kind="small">You are here, to within about {fix.metres < 1000 ? `${Math.max(5, Math.round(fix.metres / 5) * 5)} metres` : `${Math.round(fix.metres / 1000)} km`}.</T>}
    {live && !fix && <T kind="small">Finding your location…</T>}
    {pin && !card && <T kind="small">Pinned at {[countryAt(pin), pinLabel(pin)].filter(Boolean).join(' · ')}</T>}
    <Note text={error} bad />
  </View>
}
