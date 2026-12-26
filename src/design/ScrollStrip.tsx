import { Children, useEffect, useRef, useState, type ReactNode, type ComponentRef } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { Glyph } from './Glyph'
import { useTheme } from './theme'
import { useReducedMotion } from '../motion/useReducedMotion'

/** Touch and trackpad scrolling with explicit paging for keyboard and mouse. */
export function ScrollStrip({ label, selected, children }: { label: string; selected: number; children: ReactNode }) {
  const c = useTheme(), reduced = useReducedMotion()
  const ref = useRef<ComponentRef<typeof ScrollView>>(null)
  const items = useRef<{ x: number; width: number }[]>([])
  const [width, setWidth] = useState(0), [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const arrows = width > 0 && total > width + 1
  const visible = arrows ? width - 88 : width
  const move = (x: number) => ref.current?.scrollTo({ x: Math.max(0, Math.min(x, total - visible)), animated: !reduced })
  useEffect(() => {
    const item = items.current[selected]
    if (!item || !arrows) return
    if (item.x < offset || item.x + item.width > offset + visible) move(item.x - (visible - item.width) / 2)
  }, [selected, visible, total])
  function arrow(dir: number) {
    const back = dir < 0, disabled = back ? offset < 1 : offset + visible >= total - 1
    return <Pressable accessibilityRole="button" accessibilityLabel={(back ? 'Previous ' : 'More ') + label}
      disabled={disabled} accessibilityState={{ disabled }} onPress={() => move(offset + dir * Math.max(80, visible - 48))}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .28 : 1 }}>
      <Glyph name={back ? 'arrow-left' : 'arrow-right'} size={18} color={c.ink} />
    </Pressable>
  }
  return <View onLayout={e => setWidth(e.nativeEvent.layout.width)}
    style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
    {arrows && arrow(-1)}
    <ScrollView horizontal ref={ref} accessibilityLabel={label} showsHorizontalScrollIndicator={false}
      style={{ flex: 1, minWidth: 0 }} contentContainerStyle={{ gap: 8, padding: 4 }}
      onContentSizeChange={w => setTotal(w)} scrollEventThrottle={32}
      onScroll={e => setOffset(e.nativeEvent.contentOffset.x)}>
      {Children.map(children, (child, i) => <View onLayout={e => { items.current[i] = e.nativeEvent.layout }}>{child}</View>)}
    </ScrollView>
    {arrows && arrow(1)}
  </View>
}
