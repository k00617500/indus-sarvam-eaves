import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Image, PanResponder, Platform, Pressable, View, type GestureResponderEvent } from 'react-native'
import { useTheme } from '../design/theme'
import { IconButton, Row, T } from '../design/ui'

export interface Mark { box: number[] | null; label: string; tag: string; color: string; on: boolean; main: boolean }
type Box = [number, number, number, number]
const MAX = 6
const spread = (e: GestureResponderEvent) => { const [a, b] = e.nativeEvent.touches as unknown as { pageX: number; pageY: number }[]; return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0 }

/** A photo that zooms with buttons, a wheel or two fingers, moves when dragged, and lets the person draw a box around the words they want. */
export function PhotoView({ uri, width, height, marks, busy, drawing, onMark, onArea }: {
  uri: string; width: number; height: number; marks: Mark[]; busy?: boolean; /** Dragging draws a box instead of moving the photo. */ drawing: boolean
  onMark: (i: number) => void; /** The drawn box, as shares of the photo. */ onArea: (box: Box) => void
}) {
  const c = useTheme()
  const [view, setView] = useState({ z: 1, x: 0, y: 0 })
  const [area, setArea] = useState<Box>()
  const frame = useRef<ComponentRef<typeof View>>(null)
  const fit = (z: number, x: number, y: number) => { const k = Math.max(1, Math.min(MAX, z)); return { z: k, x: Math.min(0, Math.max(width * (1 - k), x)), y: Math.min(0, Math.max(height * (1 - k), y)) } }
  /** Zooms so that the point under the fingers or the mouse stays where it is. */
  const zoomAt = (from: { z: number; x: number; y: number }, z: number, px: number, py: number) => { const k = Math.max(1, Math.min(MAX, z)) / from.z; return fit(from.z * k, px - (px - from.x) * k, py - (py - from.y) * k) }
  const live = useRef({ view, drawing, onArea, fit, zoomAt }); live.current = { view, drawing, onArea, fit, zoomAt }
  const start = useRef({ view, gap: 0, x: 0, y: 0 })
  const drawn = useRef<Box>(undefined)
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: e => live.current.drawing || e.nativeEvent.touches.length > 1,
    onStartShouldSetPanResponderCapture: e => live.current.drawing || e.nativeEvent.touches.length > 1,
    onMoveShouldSetPanResponderCapture: (e, g) => live.current.drawing || e.nativeEvent.touches.length > 1 || (live.current.view.z > 1 && Math.hypot(g.dx, g.dy) > 5),
    onPanResponderGrant: e => {
      start.current = { view: live.current.view, gap: 0, x: 0, y: 0 }
      const page = e.nativeEvent; frame.current?.measureInWindow((x, y) => { const off = Platform.OS === 'web' ? { x: window.scrollX, y: window.scrollY } : { x: 0, y: 0 }; start.current.x = page.pageX - x - off.x; start.current.y = page.pageY - y - off.y })
      drawn.current = undefined; setArea(undefined)
    },
    onPanResponderMove: (e, g) => {
      const s = start.current, now = live.current
      if (e.nativeEvent.touches.length > 1) { const gap = spread(e); if (!s.gap) s.gap = gap; else setView(now.zoomAt(s.view, s.view.z * gap / s.gap, s.x, s.y)); return }
      if (now.drawing) {
        const at = (px: number, py: number) => [Math.max(0, Math.min(1, (px - s.view.x) / s.view.z / width)), Math.max(0, Math.min(1, (py - s.view.y) / s.view.z / height))] as const
        const a = at(s.x, s.y), b = at(s.x + g.dx, s.y + g.dy)
        drawn.current = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; setArea(drawn.current)
      } else if (!s.gap) setView(now.fit(s.view.z, s.view.x + g.dx, s.view.y + g.dy))
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: () => { const b = drawn.current; setArea(undefined); if (b && b[2] - b[0] > .03 && b[3] - b[1] > .015) live.current.onArea(b) },
  })).current
  useEffect(() => {
    if (Platform.OS !== 'web') return
    const el = frame.current as unknown as HTMLElement | null
    const wheel = (e: WheelEvent) => {
      // The page scrolls as usual until the person zooms with Ctrl, a trackpad pinch, or is already zoomed in.
      if (!e.ctrlKey && live.current.view.z === 1) return
      e.preventDefault(); const r = el!.getBoundingClientRect(); setView(v => live.current.zoomAt(v, v.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), e.clientX - r.left, e.clientY - r.top))
    }
    el?.addEventListener('wheel', wheel, { passive: false })
    return () => el?.removeEventListener('wheel', wheel)
  }, [])
  useEffect(() => setView({ z: 1, x: 0, y: 0 }), [uri, width, height])
  const by = (k: number) => setView(v => zoomAt(v, v.z * k, width / 2, height / 2))
  const w = width * view.z, h = height * view.z
  return <View style={{ gap: 10, alignItems: 'center' }}>
    <View ref={frame} {...pan.panHandlers} {...{ dataSet: busy ? { scan: 'on' } : {} }} style={[{ width, height, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000' }, Platform.OS === 'web' && ({ touchAction: drawing || view.z > 1 ? 'none' : 'pan-y', cursor: drawing ? 'crosshair' : view.z > 1 ? 'grab' : undefined, userSelect: 'none' } as object)]}>
      <View style={{ position: 'absolute', left: view.x, top: view.y, width: w, height: h }}>
        <Image source={{ uri }} accessibilityLabel="Your photo" style={{ width: w, height: h }} />
        {marks.map((m, i) => m.box && <Pressable key={i} accessibilityRole="button" accessibilityLabel={m.label} accessibilityState={{ selected: m.on }} aria-pressed={m.on} disabled={drawing} onPress={() => onMark(i)}
          style={{ position: 'absolute', left: m.box[0]! * w, top: m.box[1]! * h, width: Math.max(16, (m.box[2]! - m.box[0]!) * w), height: Math.max(16, (m.box[3]! - m.box[1]!) * h), borderWidth: m.on ? 3 : 1.5, borderRadius: 5, borderColor: m.color, backgroundColor: m.on ? m.color + '3A' : 'transparent' }}>
          <View style={{ position: 'absolute', left: -1, top: m.box[1]! * h > 24 ? -22 : 0, backgroundColor: m.color, paddingHorizontal: 5, borderRadius: 3 }}><T kind="label" lines={1} color="#0B0C10" style={{ fontSize: 12, lineHeight: 18 }}>{m.tag}</T></View>
        </Pressable>)}
        {area && <View pointerEvents="none" style={{ position: 'absolute', left: area[0] * w, top: area[1] * h, width: (area[2] - area[0]) * w, height: (area[3] - area[1]) * h, borderWidth: 2, borderStyle: 'dashed', borderColor: c.action, backgroundColor: '#DFFA5633' }} />}
      </View>
    </View>
    <Row style={{ justifyContent: 'center' }}>
      <IconButton icon="zoom-out" label="Zoom out" onPress={() => by(1 / 1.5)} /><T kind="label" center style={{ width: 52, fontVariant: ['tabular-nums'] }}>{Math.round(view.z * 100)}%</T><IconButton icon="zoom-in" label="Zoom in" onPress={() => by(1.5)} />
      {view.z > 1 && <IconButton icon="maximize" label="Show the whole photo" onPress={() => setView({ z: 1, x: 0, y: 0 })} />}
    </Row>
  </View>
}
