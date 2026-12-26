import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Frame } from '../core/handBody'
import { blend } from '../core/signPhrases'
import { useReducedMotion } from '../motion/useReducedMotion'
import { FlatHands, type StageHand, type StageProps } from './HandShape'
import type { handScene } from './handScene'

type Stage = ReturnType<typeof handScene>
const SWITCH = 340
const ease = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** Soft 3D hands. Drag or use the arrow keys to turn them, tap to face the front again. */
export function HandStage(props: StageProps) {
  const { width, height, label, trail, frame } = props
  const ref = useRef<HTMLCanvasElement>(null), stage = useRef<Stage>(undefined), reduced = useReducedMotion()
  const visible = useRef(true), [failed, setFailed] = useState(false), [side, setSide] = useState(false)
  const now = useRef(props); now.current = props
  const angle = useRef({ yaw: 0, pitch: 0 }), held = useRef<{ x: number; y: number; far: number }>(undefined)
  const shown = useRef<{ name: string; hands: readonly StageHand[]; frame: Frame; from?: { hands: readonly StageHand[]; frame: Frame; at: number } }>(undefined)
  const scale = typeof devicePixelRatio === 'number' ? Math.min(2, Math.max(1.5, devicePixelRatio)) : 1.5

  const paint = () => {
    const { hands, frame, name } = now.current, at = performance.now(), old = shown.current
    // Another sign: the hand that is on the screen moves into it. A hand that was not there simply appears.
    const from = old && old.name !== name ? reduced ? undefined : { hands: old.hands, frame: old.frame, at } : old?.from
    const k = from ? Math.min(1, (at - from.at) / SWITCH) : 1, e = ease(k)
    const drawn = k < 1 ? hands.map(h => { const was = from!.hands.find(o => o.tone === h.tone); return was ? { ...h, points: blend(was.points, h.points, e) } : h }) : hands
    const seen = k < 1 ? { x: mix(from!.frame.x, frame.x, e), y: mix(from!.frame.y, frame.y, e), wide: mix(from!.frame.wide, frame.wide, e), tall: mix(from!.frame.tall, frame.tall, e) } : frame
    shown.current = { name, hands: drawn, frame: seen, from: k < 1 ? from : undefined }
    // A device that cannot draw this gets the flat hands. An error here would take the whole page away.
    if (visible.current && stage.current) try { stage.current.draw(drawn, seen, angle.current.yaw, angle.current.pitch, reduced ? 0 : at / 1000) } catch { const old = stage.current; stage.current = undefined; old.end(); setFailed(true); return false }
    return k < 1
  }
  const paintNow = useRef(paint); paintNow.current = paint
  useEffect(() => {
    let gone = false
    let made: Stage | undefined
    void import('./handScene').then(async m => {
      if (gone || !ref.current) return
      made = m.handScene(ref.current)
      await made.ready
      if (gone) return
      stage.current = made; made.resize(Math.round(now.current.width * scale), Math.round(now.current.height * scale)); paintNow.current()
    }).catch(() => { if (!gone) setFailed(true) })
    const lost = () => { if (!gone) setFailed(true) }, el = ref.current
    el?.addEventListener('webglcontextlost', lost)
    // Nothing is drawn while the hand is scrolled out of view.
    const watch = new IntersectionObserver(all => { const was = visible.current; visible.current = !!all[all.length - 1]?.isIntersecting; if (!was && visible.current) paintNow.current() })
    if (el) watch.observe(el)
    return () => { gone = true; watch.disconnect(); el?.removeEventListener('webglcontextlost', lost); made?.end(); stage.current = undefined }
  }, [])
  useLayoutEffect(() => { stage.current?.resize(Math.round(width * scale), Math.round(height * scale)); paintNow.current() }, [width, height])
  // The clock of the demo draws the hands. While it stands still, only a switch to another sign needs its own steps.
  useLayoutEffect(() => { let frame = 0; const step = () => { if (paintNow.current()) frame = requestAnimationFrame(step) }; step(); return () => cancelAnimationFrame(frame) }, [props.hands])
  useEffect(() => { angle.current = { yaw: 0, pitch: 0 }; setSide(false); paintNow.current() }, [props.name])

  const turn = (dx: number, dy: number) => { const a = angle.current; angle.current = { yaw: a.yaw + dx, pitch: Math.max(-1.1, Math.min(1.1, a.pitch + dy)) }; setSide(true); paintNow.current() }
  const face = () => { angle.current = { yaw: 0, pitch: 0 }; setSide(false); paintNow.current() }
  if (failed) return <FlatHands {...props} />
  const zoom = Math.min(width / frame.wide, height / frame.tall)
  const line = trail && trail.length > 1 && !side ? trail.map(([x, y]) => `${(width / 2 + (x - frame.x) * zoom).toFixed(1)},${(height / 2 + (y - frame.y) * zoom).toFixed(1)}`).join(' ') : ''
  return <div style={{ position: 'relative', width, height }}>
    <canvas ref={ref} role="application" aria-roledescription="3D hand" tabIndex={0} aria-label={`${label} Drag or use the arrow keys to turn it. Home faces it forward.`} style={{ width, height, display: 'block', touchAction: 'pan-y', cursor: 'grab', borderRadius: 12 }}
      onPointerDown={e => { held.current = { x: e.clientX, y: e.clientY, far: 0 }; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerMove={e => { const h = held.current; if (!h) return; const dx = e.clientX - h.x, dy = e.clientY - h.y; held.current = { x: e.clientX, y: e.clientY, far: h.far + Math.abs(dx) + Math.abs(dy) }; turn(dx * .012, dy * .008) }}
      onPointerUp={() => { if (held.current && held.current.far < 5) face(); held.current = undefined }} onPointerCancel={() => { held.current = undefined }}
      onKeyDown={e => { const by = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2] }[e.key]; if (by) { e.preventDefault(); turn(by[0]!, by[1]!) } else if (e.key === 'Home') face() }} />
    {!!line && <svg width={width} height={height} aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}><polyline points={line} fill="none" stroke="#fff" strokeOpacity={.9} strokeWidth={Math.max(3, width / 55)} strokeLinecap="round" strokeLinejoin="round" /></svg>}
  </div>
}

const stills = new Map<string, Promise<string>>()
let studio: Promise<{ canvas: HTMLCanvasElement; scene: Stage }> | undefined, queue: Promise<unknown> = Promise.resolve()
/** Small pictures share one drawing surface, are made one at a time, and are kept for the visit. */
function still(name: string, hands: readonly StageHand[], frame: Frame, px: number): Promise<string> {
  const key = `${name} ${px}`, old = stills.get(key)
  if (old) return old
  const made = queue.then(async () => {
    const { canvas, scene } = await (studio ??= import('./handScene').then(m => { const canvas = document.createElement('canvas'); return { canvas, scene: m.handScene(canvas) } }))
    await scene.ready
    scene.resize(px, px); scene.draw(hands, frame, 0, 0, 0)
    if (canvas.getContext('webgl2')?.isContextLost()) throw new Error('The drawing surface was lost.')
    const url = canvas.toDataURL('image/png')
    await new Promise(r => setTimeout(r))
    return url
  })
  queue = made.catch(() => {}); stills.set(key, made); made.catch(() => { stills.delete(key); const old = studio; studio = undefined; void old?.then(s => s.scene.end(), () => {}) })
  return made
}
export function HandStill({ hands, frame, size, name }: { hands: readonly StageHand[]; frame: Frame; size: number; name: string }) {
  const [src, setSrc] = useState(''), [failed, setFailed] = useState(false)
  useEffect(() => { let here = true; setSrc(''); setFailed(false); still(name, hands, frame, Math.round(size * 2)).then(s => { if (here) setSrc(s) }, () => { if (here) setFailed(true) }); return () => { here = false } }, [name, size])
  if (failed) return <FlatHands hands={hands} frame={frame} width={size} height={size} label="" name={name} />
  return <div style={{ width: size, height: size }}>{src && <img src={src} alt="" draggable={false} style={{ width: size, height: size, display: 'block' }} />}</div>
}
