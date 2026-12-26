import { useMemo, useRef, useState } from 'react'
import { Image, Modal, PanResponder, Platform, View } from 'react-native'
import { useTheme } from '../design/theme'
import { Button, IconButton, Row, T } from '../design/ui'

export interface Crop { originX: number; originY: number; width: number; height: number }
const SIDE = 280, MOST = 4

/** Drag the photo and zoom it until the circle holds what you want. */
export function Cropper({ uri, width, height, onDone, onCancel }: { uri: string; width: number; height: number; onDone: (c: Crop) => void; onCancel: () => void }) {
  const c = useTheme()
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 })
  const base = SIDE / Math.min(width, height)
  const hold = (v: { zoom: number; x: number; y: number }) => {
    const zoom = Math.max(1, Math.min(MOST, v.zoom)), rx = (width * base * zoom - SIDE) / 2, ry = (height * base * zoom - SIDE) / 2
    return { zoom, x: Math.max(-rx, Math.min(rx, v.x)), y: Math.max(-ry, Math.min(ry, v.y)) }
  }
  const live = useRef(view); live.current = view
  const from = useRef(view)
  const drag = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { from.current = live.current },
    onPanResponderMove: (_, g) => setView(hold({ ...from.current, x: from.current.x + g.dx, y: from.current.y + g.dy })),
  }), [width, height])
  const move = (dx: number, dy: number, dz = 1) => setView(v => hold({ zoom: v.zoom * dz, x: v.x + dx, y: v.y + dy }))
  const done = () => {
    const scale = base * view.zoom, side = Math.min(width, height, Math.round(SIDE / scale))
    const at = (size: number, shift: number) => Math.max(0, Math.min(size - side, Math.round(size / 2 - shift / scale - side / 2)))
    onDone({ originX: at(width, view.x), originY: at(height, view.y), width: side, height: side })
  }
  const w = width * base * view.zoom, h = height * base * view.zoom
  return <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.85)', alignItems: 'center', justifyContent: 'center', padding: 16, gap: 16 }}>
      <T kind="heading" color="#fff">Move and zoom your photo</T>
      <View {...drag.panHandlers} accessibilityLabel="Drag to move the photo" style={[{ width: SIDE, height: SIDE, overflow: 'hidden', borderRadius: 16 }, Platform.OS === 'web' ? { cursor: 'move', touchAction: 'none', userSelect: 'none' } as object : {}]}>
        <Image source={{ uri }} style={{ position: 'absolute', width: w, height: h, left: (SIDE - w) / 2 + view.x, top: (SIDE - h) / 2 + view.y }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: SIDE, height: SIDE, borderRadius: SIDE / 2, borderWidth: 2, borderColor: c.action }} />
      </View>
      <Row style={{ justifyContent: 'center' }}>
        <IconButton icon="zoom-out" label="Zoom out" onPress={() => move(0, 0, 1 / 1.2)} />
        <IconButton icon="zoom-in" label="Zoom in" onPress={() => move(0, 0, 1.2)} />
        <IconButton icon="arrow-left" label="Move left" onPress={() => move(-20, 0)} />
        <IconButton icon="arrow-right" label="Move right" onPress={() => move(20, 0)} />
        <IconButton icon="chevron-up" label="Move up" onPress={() => move(0, -20)} />
        <IconButton icon="chevron-down" label="Move down" onPress={() => move(0, 20)} />
      </Row>
      <Row style={{ justifyContent: 'center' }}><Button kind="primary" icon="check" label="Use this" onPress={done} /><Button label="Cancel" onPress={onCancel} /></Row>
    </View>
  </Modal>
}
