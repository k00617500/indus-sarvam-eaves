import { useRef, useState } from 'react'
import { Platform, View } from 'react-native'
import { useTheme } from '../design/theme'
import { fx } from './fx'

const HEIGHT = 64

/** One fine line for each phrase. Drag along it, tap it, or use the arrow keys. Phrases already tried stand a little taller. */
export function Ribbon({ count, at, known, label, onMove }: { count: number; at: number; known: boolean[]; label: string; onMove: (i: number) => void }) {
  const c = useTheme()
  const [width, setWidth] = useState(0)
  const from = useRef({ left: 0, x: 0, y: 0, moved: false })
  const pad = 2, span = Math.max(1, width - pad * 2), step = span / Math.max(1, count - 1)
  const x = (i: number) => pad + i * step
  const to = (page: number) => onMove(Math.max(0, Math.min(count - 1, Math.round((page - from.current.left - pad) / step))))
  const keys = Platform.OS === 'web' ? { tabIndex: 0, /* Dragging must not select the words below. */ onMouseDown: (e: { preventDefault: () => void; currentTarget: { focus: (o: object) => void } }) => { e.preventDefault(); e.currentTarget.focus({ preventScroll: true }) }, onKeyDown: (e: { key: string; preventDefault: () => void }) => {
    const by = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key]
    if (!by) return
    e.preventDefault(); onMove(Math.max(0, Math.min(count - 1, at + by)))
  } } as object : {}
  return <View {...fx('swipe')} {...keys} accessible accessibilityRole="adjustable" accessibilityLabel="Phrases" aria-valuemin={1} aria-valuemax={count} aria-valuenow={at + 1} aria-valuetext={label}
    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => onMove(Math.max(0, Math.min(count - 1, at + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
    onLayout={e => setWidth(e.nativeEvent.layout.width)}
    onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
    onResponderGrant={e => { from.current = { left: e.nativeEvent.pageX - e.nativeEvent.locationX, x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, moved: false } }}
    // A scroll that starts here should not change the phrase, so wait for a clear sideways move.
    onResponderMove={e => { if (from.current.moved ||= Math.abs(e.nativeEvent.pageX - from.current.x) > Math.max(6, Math.abs(e.nativeEvent.pageY - from.current.y))) to(e.nativeEvent.pageX) }}
    onResponderRelease={e => { if (!from.current.moved) to(e.nativeEvent.pageX) }} style={{ height: HEIGHT }}>
    {width > 0 && <View pointerEvents="none" style={{ flex: 1 }}>
      {known.map((k, i) => {
        const here = i === at, tall = here ? 44 : k ? 26 : 16, wide = here ? 3 : 1.5
        return <View key={i} style={{ position: 'absolute', left: x(i) - wide / 2, top: (HEIGHT - tall) / 2, width: wide, height: tall, borderRadius: 2, backgroundColor: here ? c.accent : c.ink, opacity: here ? 1 : i < at ? .8 : .28 }} />
      })}
    </View>}
  </View>
}
