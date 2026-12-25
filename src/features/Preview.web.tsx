import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { useIsDark, useTheme } from '../design/theme'
import { Button, Row, T } from '../design/ui'
import { useReducedMotion } from '../motion/useReducedMotion'
import { isDemo } from '../platform/demo'

const NIGHT = ['#0B1140', '#1D2A8C', '#3D4BFF', '#6B4DF5', '#8B3DF0', '#1F7FD8', '#14B89C', '#C9A2FF']
const DAY = ['#E3EAFF', '#C3D0FF', '#9DB1FF', '#B9A4FF', '#D9BEFF', '#A8DCFF', '#9FE8D8', '#FFFFFF']
const SIZES = [['Phone', 390], ['iPhone Duo', 626], ['Desktop', 0]] as const

/** Woven squares that drift slowly and light up under the pointer. */
function Mosaic({ width, height }: { width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const dark = useIsDark()
  const reduced = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current!, g = canvas.getContext('2d')!, ratio = Math.min(2, devicePixelRatio || 1), cell = 24
    canvas.width = width * ratio; canvas.height = height * ratio; g.scale(ratio, ratio)
    const tones = dark ? NIGHT : DAY
    let mx = -999, my = -999, frame = 0, last = 0, visible = true
    const draw = (now: number) => {
      const t = now / 2600
      for (let y = 0; y * cell < height; y++) for (let x = 0; x * cell < width; x++) {
        const grain = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1
        const wave = Math.sin(x * .23 + t) + Math.sin(y * .31 - t * .7) + Math.sin((x + y) * .13 + t * .5)
        const glow = Math.max(0, 1 - Math.hypot(x * cell + 12 - mx, y * cell + 12 - my) / 130)
        const i = Math.floor(((wave + 3) / 6 * .75 + grain * .25 + glow * .35) * tones.length)
        g.fillStyle = tones[Math.min(tones.length - 1, i)]!
        g.fillRect(x * cell, y * cell, cell, cell)
        g.fillStyle = dark ? '#FFFFFF24' : '#482DAA1C'
        if (grain < .22) for (let k = 3; k < cell; k += 5) g.fillRect(x * cell, y * cell + k, cell, 1)
        else if (grain < .4) for (let a = 4; a < cell; a += 6) for (let b = 4; b < cell; b += 6) g.fillRect(x * cell + a, y * cell + b, 1.5, 1.5)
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
  }, [width, height, dark, reduced])
  return <canvas ref={ref} aria-hidden style={{ width, height, display: 'block', position: 'absolute', inset: 0 }} />
}

/** The real app in a frame, with an invented learner. Saving and sending are switched off inside it. */
export function Preview({ width }: { width: number }) {
  const c = useTheme()
  const dark = useIsDark()
  const [page, setPage] = useState('')
  const [run, setRun] = useState(0)
  const wide = width >= 820
  const [size, setSize] = useState(2)
  const height = wide ? 680 : 640
  if (isDemo) return null
  const base = process.env.EXPO_BASE_URL ?? ''
  const frame = wide ? SIZES[size]![1] || width : width
  return <View style={{ borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
    <Row style={{ justifyContent: 'space-between', padding: 12 }}>
      {wide ? <Row><T kind="small">Preview as</T>{SIZES.map(([name], i) => <Button key={name} label={name} selected={i === size} onPress={() => setSize(i)} />)}</Row> : <T kind="label">Live preview</T>}
      <Row>
        {page ? <Button kind="plain" icon="refresh-cw" label="Reload" onPress={() => setRun(run + 1)} /> : null}
        {page ? <Button kind="plain" icon="x" label="Close" onPress={() => setPage('')} /> : null}
      </Row>
    </Row>
    <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      <Mosaic width={width} height={height} />
      {page
        ? <iframe key={page + run + dark} title="eaves preview" allow="microphone 'none'; camera 'none'; geolocation 'none'" src={`${base}/app/${page}?demo=1&theme=${dark ? 'dark' : 'light'}`}
            style={{ width: frame, maxWidth: '100%', height: frame < width ? height - 32 : height, border: 0, borderRadius: frame < width ? 26 : 0, background: c.bg, position: 'relative', transition: 'width .4s cubic-bezier(.2,.8,.2,1)' }} />
        : <View style={{ backgroundColor: c.bg, borderRadius: 28, padding: 26, gap: 12, maxWidth: 480, marginHorizontal: 16, alignItems: 'center' }}>
            <T kind="title" center>Try eaves, right here</T>
            <T center color={c.muted}>The real app with a sample learner. Click anything. Saving and sending are switched off.</T>
            <Row style={{ justifyContent: 'center' }}>
              <Button kind="primary" icon="book-open" label="Learn" onPress={() => setPage('learn')} />
              <Button icon="mic" label="Listen" onPress={() => setPage('listen')} />
              <Button icon="bar-chart-2" label="Progress" onPress={() => setPage('progress')} />
            </Row>
          </View>}
    </View>
  </View>
}
