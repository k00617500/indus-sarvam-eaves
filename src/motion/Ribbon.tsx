import { useRef, useState } from 'react'
import { Platform, View } from 'react-native'
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg'
import { useIsDark, useTheme } from '../design/theme'
import { fx } from './fx'

const HEIGHT = 124

/** One lens for each phrase. Drag along it, or use the arrow keys, to move through them. `known` puts a dot under what has been tried. */
export function Ribbon({ count, at, known, label, onMove }: { count: number; at: number; known: boolean[]; label: string; onMove: (i: number) => void }) {
  const c = useTheme()
  const dark = useIsDark()
  const [width, setWidth] = useState(0)
  const left = useRef(0)
  const pad = 18, span = Math.max(1, width - pad * 2), step = span / Math.max(1, count - 1)
  const x = (i: number) => pad + i * step
  const to = (page: number) => onMove(Math.max(0, Math.min(count - 1, Math.round((page - left.current - pad) / step))))
  const lens = (i: number) => {
    // Lenses overlap into one ribbon in the middle and thin out into slivers at both ends.
    const edge = Math.min(1, (Math.min(i, count - 1 - i) + .6) / 6), w = step * (.35 + .85 * edge), tall = 34 + 8 * edge, m = HEIGHT / 2 - 8
    return `M${x(i)} ${m - tall}Q${x(i) + w * 1.5} ${m} ${x(i)} ${m + tall}Q${x(i) - w * 1.5} ${m} ${x(i)} ${m - tall}Z`
  }
  const keys = Platform.OS === 'web' ? { tabIndex: 0, onKeyDown: (e: { key: string; preventDefault: () => void }) => {
    const by = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key]
    if (!by) return
    e.preventDefault(); onMove(Math.max(0, Math.min(count - 1, at + by)))
  } } as object : {}
  return <View {...fx('swipe')} {...keys} accessible accessibilityRole="adjustable" accessibilityLabel="Phrases" aria-valuemin={1} aria-valuemax={count} aria-valuenow={at + 1} aria-valuetext={label}
    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => onMove(Math.max(0, Math.min(count - 1, at + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
    onLayout={e => setWidth(e.nativeEvent.layout.width)}
    onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
    onResponderGrant={e => { left.current = e.nativeEvent.pageX - e.nativeEvent.locationX; to(e.nativeEvent.pageX) }}
    onResponderMove={e => to(e.nativeEvent.pageX)} style={{ height: HEIGHT }}>
    {width > 0 && <View pointerEvents="none"><Svg width={width} height={HEIGHT}>
      <Defs><LinearGradient id="heat" gradientUnits="userSpaceOnUse" x1={pad} y1="0" x2={Math.max(pad + 40, x(at))} y2="0">
        <Stop offset="0" stopColor="#D65BB0" /><Stop offset=".45" stopColor="#F4588F" /><Stop offset=".8" stopColor="#FF7A6B" /><Stop offset="1" stopColor="#F08BC0" />
      </LinearGradient></Defs>
      <G>{Array.from({ length: count }, (_, i) => <Path key={i} d={lens(i)} fill={i <= at ? 'url(#heat)' : dark ? '#8FA6CF' : '#5B76A8'} fillOpacity={i <= at ? .82 : .2} stroke={dark ? '#FFFFFF' : '#23365C'} strokeOpacity={i <= at ? .12 : .16} strokeWidth={.8} />)}</G>
      {known.map((k, i) => k ? <Circle key={i} cx={x(i)} cy={HEIGHT - 8} r={2.2} fill={c.accent} /> : null)}
      <Line x1={x(at)} x2={x(at)} y1={2} y2={HEIGHT - 16} stroke={c.ink} strokeOpacity={.6} strokeWidth={1} />
      <Circle cx={x(at)} cy={HEIGHT / 2 - 8} r={13} fill={dark ? '#2B3B5C' : '#FFFFFF'} fillOpacity={.92} stroke={c.ink} strokeOpacity={.5} />
      <Circle cx={x(at)} cy={HEIGHT / 2 - 8} r={3.4} fill={c.ink} />
    </Svg></View>}
  </View>
}
