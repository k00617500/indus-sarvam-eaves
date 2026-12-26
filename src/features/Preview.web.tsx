import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../design/theme'
import { Button, Row, T } from '../design/ui'
import { RAMP } from '../motion/landPixels'
import { useReducedMotion } from '../motion/useReducedMotion'
import { isDemo } from '../platform/demo'

/** Quiet greys. Colour comes only from the pointer. */
const NIGHT = ['#0B0B0D', '#101013', '#15161A', '#1B1C21', '#22242A', '#2A2C34', '#343741', '#40444F']

/** Woven squares that drift slowly and light up under the pointer. */
function Mosaic({ width, height }: { width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, g = canvas.getContext('2d')!, ratio = Math.min(2, devicePixelRatio || 1), cell = 14
    canvas.width = width * ratio; canvas.height = height * ratio; g.scale(ratio, ratio)
    const tones = NIGHT
    let mx = -999, my = -999, frame = 0, last = 0, visible = true
    const draw = (now: number) => {
      const t = now / 2600
      for (let y = 0; y * cell < height; y++) for (let x = 0; x * cell < width; x++) {
        const grain = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1
        const wave = Math.sin(x * .23 + t) + Math.sin(y * .31 - t * .7) + Math.sin((x + y) * .13 + t * .5)
        const glow = Math.max(0, 1 - Math.hypot(x * cell + 12 - mx, y * cell + 12 - my) / 170)
        const i = Math.floor(((wave + 3) / 6 * .8 + grain * .2) * tones.length)
        g.fillStyle = tones[Math.min(tones.length - 1, i)]!
        g.fillRect(x * cell, y * cell, cell - 2, cell - 2)
        if (glow > 0) { g.globalAlpha = glow; g.fillStyle = RAMP[Math.round((1 - glow) * 50)]!; g.fillRect(x * cell, y * cell, cell - 2, cell - 2); g.globalAlpha = 1 }
      }
    }
    const move = (e: PointerEvent) => { const box = canvas.getBoundingClientRect(); mx = e.clientX - box.left; my = e.clientY - box.top }
    const leave = () => { mx = my = -999 }
    const tick = (now: number) => { if (visible && now - last > 50) { last = now; draw(now) } frame = requestAnimationFrame(tick) }
    const seen = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting })
    seen.observe(canvas)
    const area = canvas.parentElement!
    area.addEventListener('pointermove', move); area.addEventListener('pointerleave', leave)
    draw(0); if (!reduced) frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); seen.disconnect(); area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', leave) }
  }, [width, height, reduced])
  return <canvas ref={ref} aria-hidden style={{ width, height, display: 'block', position: 'absolute', inset: 0 }} />
}

/** The real app in a frame, showing the demo account of Aarav (PIN 1234). Saving and sending are switched off inside it. */
export function Preview({ width }: { width: number }) {
  const c = useTheme()
  const [page, setPage] = useState('')
  const [run, setRun] = useState(0)
  const wide = width >= 820
  const height = wide ? 680 : 640
  if (isDemo) return null
  const base = process.env.EXPO_BASE_URL ?? ''
  const frame = width
  return <View style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
    {!!page && <Row style={{ justifyContent: 'flex-end', padding: 12 }}>
      <Button kind="plain" icon="refresh-cw" label="Reload" onPress={() => setRun(run + 1)} />
      <Button kind="plain" icon="x" label="Close" onPress={() => setPage('')} />
    </Row>}
    <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      <Mosaic width={width} height={height} />
      {page
        ? <iframe key={page + run} title="eaves preview" allow="microphone 'none'; camera 'none'; geolocation 'none'" src={`${base}/app/${page}?demo=1`}
            style={{ width: frame, maxWidth: '100%', height: frame < width ? height - 32 : height, border: 0, borderRadius: frame < width ? 26 : 0, background: c.bg, position: 'relative', transition: 'width .4s cubic-bezier(.2,.8,.2,1)' }} />
        : <View style={{ backgroundColor: c.bg, borderRadius: 16, padding: 26, gap: 12, maxWidth: 480, marginHorizontal: 16, alignItems: 'center' }}>
            <T kind="title" center>Try eaves, right here</T>
            <T center color={c.muted}>The real app as Aarav, an invented learner from India who is learning English. Its demo PIN is 1234. Saving and sending are switched off here.</T>
            <Row style={{ justifyContent: 'center' }}>
              <Button kind="primary" icon="book-open" label="Learn" onPress={() => setPage('learn')} />
              <Button icon="mic" label="Listen" onPress={() => setPage('listen')} />
              <Button icon="bar-chart-2" label="Progress" onPress={() => setPage('progress')} />
              <Button icon="users" label="Community" onPress={() => setPage('community')} />
            </Row>
          </View>}
    </View>
  </View>
}
