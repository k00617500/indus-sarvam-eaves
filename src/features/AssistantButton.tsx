import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { PanResponder, Platform, Pressable, View } from 'react-native'
import { useApp } from '../state'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { useLayout } from '../design/ui'
import { Avatar } from './Avatar'
import { act } from '../motion/fx'

/** The person's own animal opens the assistant. It can be dragged anywhere, and closed with its small x. */
export function AssistantButton() {
  const router = useRouter()
  const app = useApp()
  const c = useTheme()
  const { short, two } = useLayout()
  // Smaller on a phone, so it covers less of the page.
  const SIZE = two ? 58 : 46
  const { x, y, hidden } = app.data.floater
  const [room, setRoom] = useState({ w: 0, h: 0 })
  const [drag, setDrag] = useState<{ x: number; y: number }>()
  const gap = 14, wide = Math.max(1, room.w - SIZE - gap * 2), tall = Math.max(1, room.h - SIZE - gap * 2)
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  const now = useRef({ x, y, wide, tall, moved: false }); now.current = { ...now.current, x, y, wide, tall }
  const open = useRef(() => {}); open.current = () => router.push('/app/assistant')
  const pan = useRef(PanResponder.create({
    // The button under the finger would keep the touch, so this takes it first and opens the assistant itself on phones.
    onStartShouldSetPanResponderCapture: () => true,
    // A small wobble is still a tap.
    onPanResponderMove: (_, g) => { const n = now.current; if (!n.moved && Math.hypot(g.dx, g.dy) < 7) return; n.moved = true; setDrag({ x: clamp(n.x + g.dx / n.wide), y: clamp(n.y + g.dy / n.tall) }) },
    onPanResponderTerminationRequest: () => false,
    onPanResponderEnd: (_, g) => {
      const n = now.current
      if (!n.moved) { if (Platform.OS !== 'web') open.current(); return }
      const to = { x: clamp(n.x + g.dx / n.wide), y: clamp(n.y + g.dy / n.tall) }
      setDrag(undefined); app.update(d => ({ floater: { ...d.floater, ...to } })); setTimeout(() => { now.current.moved = false }, 60)
    },
  })).current
  if (hidden || short) return null
  const at = drag ?? { x, y }
  return <View pointerEvents="box-none" onLayout={e => setRoom({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 20 }}>
    {room.w > 0 && <View style={{ position: 'absolute', left: gap + at.x * wide, top: gap + at.y * tall, width: SIZE, height: SIZE }}>
      <View {...pan.panHandlers} style={[{ width: SIZE, height: SIZE }, { touchAction: 'none', userSelect: 'none', cursor: drag ? 'grabbing' : 'grab' } as object]}>
      <Pressable {...(drag ? {} : act('halo'))} accessibilityRole="button" accessibilityLabel="Ask the assistant" accessibilityHint="Drag to move it" onPress={() => { if (!now.current.moved) open.current() }}
        style={({ pressed }) => ({ width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#57CC99', backgroundColor: '#0E0F13', transform: [{ scale: pressed || drag ? .94 : 1 }] })}>
        <Avatar animal={app.data.profile.animal} name="Eaves" size={SIZE - 8} /></Pressable></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Close the assistant button" hitSlop={8} onPress={() => app.update(d => ({ floater: { ...d.floater, hidden: true } }))}
        style={{ position: 'absolute', right: -5, top: -5, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0E0F13', borderWidth: 1, borderColor: c.muted }}><Glyph name="x" size={13} color={c.ink} /></Pressable>
    </View>}
  </View>
}
