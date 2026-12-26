import { useEffect, useState, type ReactNode } from 'react'
import { AppState, Platform, Pressable, View } from 'react-native'
import Svg, { Circle, G, Path } from 'react-native-svg'
import { countryAt, outlines, pinLabel, roundPin, viewport, type Point } from '../core/map'
import { useTheme } from '../design/theme'
import { Button, Note, Row, T } from '../design/ui'
import { watchGps } from '../platform/gps'

export interface MapPlace extends Point { label: string; lang?: string; /** Shown in the bubble when there is no photo. */ hello?: string; photo?: string; icon?: 'home' | 'work' | 'study' | 'star'; kind?: 'city' | 'post' | 'spot' }
export interface MapProps {
  streetStyle?: 'dark'|'light'
  pin?: Point; onPin: (p?: Point) => void; places?: MapPlace[]; tall?: boolean; /** Moves the map here when it changes. */ focus?: Point & { zoom?: number }
  onPlace?: (p: MapPlace) => void; /** Told where the person is, once, when they let the map find them. */ onLocate?: (p: Point) => void; onHold?: (p: MapPlace) => void; /** Sits on the top left, such as a search box. */ top?: ReactNode; /** About the chosen place. */ card?: ReactNode; /** The person's own bubble. */ me?: { name: string; photo?: string }
}

const origin = { lat: 0, lon: 0 }
/** The installed app draws the built-in outline map. The web version adds streets. */
export function PinMap({ pin, onPin, places = [], focus, onPlace, top, card, onLocate }: MapProps) {
  const c = useTheme()
  const [live, setLive] = useState(false)
  const [fix, setFix] = useState<Point>()
  const [zoom, setZoom] = useState(1)
  const [error, setError] = useState('')
  const [width, setWidth] = useState(0)
  const center = fix ?? pin ?? focus ?? origin
  const box = viewport(center, zoom)
  const stop = () => { setLive(false); setFix(undefined) }
  useEffect(() => { if (focus) setZoom(4) }, [focus])
  useEffect(() => {
    if (!live) return
    let active = true, cancel: (() => void) | undefined, told = false
    const fail = () => { if (active) { stop(); setZoom(1); setError('Location unavailable. Allow GPS or tap the map to drop a pin.') } }
    void watchGps(p => { if (!active) return; setFix(p); if (!told) { told = true; onLocate?.(p) } }, fail).then(fn => { if (active) cancel = fn; else fn() }, fail)
    const sub = AppState.addEventListener('change', state => { if (state === 'background') stop() })
    return () => { active = false; cancel?.(); sub.remove() }
  }, [live])
  const choose = (p: Point) => { stop(); onPin(roundPin(p)); setError('') }
  const tapped = (p: Point) => {
    const near = places.find(o => Math.hypot(o.lat - p.lat, o.lon - p.lon) < 5 / zoom)
    if (near && onPlace) onPlace(near); else choose(p)
  }
  const marker = (p: Point, color: string) => <Circle cx={p.lon + 180} cy={90 - p.lat} r={Math.max(2.8, 2000 / width) / zoom} stroke={c.card} strokeWidth={1 / zoom} fill={color} />
  return <View style={{ gap: 12 }}>
    {top}
    <Row style={{ justifyContent: 'space-between' }}>
      <T kind="heading">World map</T>
      <Button icon={live ? 'square' : 'navigation'} label={live ? 'Stop GPS' : 'Live GPS'} selected={live} onPress={() => {
        if (live) return stop()
        setError(''); setLive(true); setZoom(4)
      }} />
    </Row>
    <Pressable accessibilityLabel="Tap the world map to pin a place" accessibilityRole="button"
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      onPress={e => {
        let { locationX, locationY } = e.nativeEvent
        // React Native Web dispatches a click, not a native touch event.
        if (Platform.OS === 'web') {
          const rect = (e.currentTarget as unknown as HTMLElement).getBoundingClientRect()
          const mouse = e.nativeEvent as unknown as MouseEvent
          locationX = mouse.detail ? mouse.clientX - rect.left : rect.width / 2
          locationY = mouse.detail ? mouse.clientY - rect.top : rect.height / 2
        }
        if (width && locationX >= 0 && locationX <= width && locationY >= 0 && locationY <= width / 2) tapped({ lat: 90 - box.y - locationY / width * box.width, lon: box.x + locationX / width * box.width - 180 })
      }} style={{ width: '100%', aspectRatio: 2, borderRadius: 18, backgroundColor: c.sky, overflow: 'hidden' }}>
      {width > 0 && <View pointerEvents="none"><Svg width={width} height={width/2} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
        <Path d={outlines} fill={c.card} stroke={c.blue} strokeOpacity={.38} fillRule="evenodd" strokeWidth={.32 / zoom} />
        {places.map((o, i) => <G key={i}>{marker(o, o.kind === 'city' ? c.violet : c.purple)}</G>)}
        {pin && marker(pin,c.purple)}
        {fix && marker(fix,c.blue)}
      </Svg></View>}
    </Pressable>
    <Row>
      {[1, 2, 4, 8].map(z => <Button key={z} label={z + '×'} selected={zoom === z} onPress={() => setZoom(z)} style={{ paddingHorizontal: 12 }} />)}
      {fix && <Button icon="map-pin" label="Pin my location" onPress={() => choose(fix)} />}
      {pin && <Button label="Remove pin" onPress={() => { onPin(); setZoom(1) }} />}
    </Row>
    {card}
    {live && <T kind="label" color={c.blue}>{fix ? 'GPS active · ' + pinLabel(fix) : 'Finding your location…'}</T>}
    {pin && <T kind="strong">Pinned · {countryAt(pin) ?? 'Approximate location'} · {pinLabel(pin)}</T>}
    <Note text={error} bad />
    <T kind="small">Tap to pin anywhere. Live GPS stays on this screen. Posts include only the pin you choose, rounded to 0.1°.</T>
  </View>
}
