import { callOf } from '../platform/calls'
import { useApp } from '../state'
import { useEffect, useRef, useState } from 'react'
import { animalOf } from '../core/animals'
import { useReducedMotion } from '../motion/useReducedMotion'

/** Three quarters to the viewer, so the face and the shape both show. */
const FRONT = -.95
const still = new Map<string, Promise<string>>()
let studio: Promise<{ canvas: HTMLCanvasElement; scene: ReturnType<typeof import('./creatureScene').creature> }> | undefined
/** A still picture of an animal. All of them share one drawing surface, because browsers allow only a few. */
export function portrait(id: string): Promise<string> {
  const old = still.get(id)
  if (old) return old
  const made = (studio ??= import('./creatureScene').then(m => { const canvas = document.createElement('canvas'), scene = m.creature(canvas); scene.resize(220); return { canvas, scene } })).then(({ canvas, scene }) => {
    scene.show(animalOf(id)!); scene.uniforms.time.value = 1.4; scene.uniforms.turn.value = FRONT; scene.uniforms.nod.value = .1; scene.draw()
    return canvas.toDataURL('image/png')
  })
  still.set(id, made); made.catch(() => still.delete(id))
  return made
}
const FRAMES = 18
const turns = new Map<string, Promise<string[]>>()
/** One full turn as pictures, drawn the first time someone points at this animal. */
const turnOf = (id: string) => {
  const old = turns.get(id)
  if (old) return old
  const made = portrait(id).then(() => studio!).then(async ({ canvas, scene }) => {
    const out: string[] = []
    for (let i = 1; i <= FRAMES; i++) {
      scene.show(animalOf(id)!); scene.uniforms.time.value = 1.4; scene.uniforms.nod.value = .1; scene.uniforms.turn.value = FRONT + i / FRAMES * Math.PI * 2; scene.draw()
      out.push(canvas.toDataURL('image/webp', .8))
      if (i % 3 === 0) await new Promise(r => setTimeout(r))
    }
    return out
  })
  turns.set(id, made); made.catch(() => turns.delete(id))
  return made
}
export function Portrait({ id, size }: { id: string; size: number }) {
  const [src, setSrc] = useState('')
  const reduced = useReducedMotion(), run = useRef(0), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reduced) return
    // The whole button spins it, not only the small picture.
    const el = box.current?.closest<HTMLElement>('[role=button],[role=link]') ?? box.current
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || run.current) return
      const mine = run.current = performance.now()
      void turnOf(id).then(frames => { const go = (i: number) => { if (run.current !== mine) return; if (i >= frames.length) { run.current = 0; return portrait(id).then(setSrc) } setSrc(frames[i]!); setTimeout(() => go(i + 1), 42) }; go(0) }, () => { run.current = 0 })
    }
    const face = () => { run.current = 0; void portrait(id).then(setSrc, () => {}) }
    el?.addEventListener('click', face)
    el?.addEventListener('pointerenter', enter)
    return () => { el?.removeEventListener('click', face); el?.removeEventListener('pointerenter', enter); run.current = 0 }
  }, [id, reduced])
  useEffect(() => { let here = true; setSrc(''); portrait(id).then(s => { if (here) setSrc(s) }, () => {}); return () => { here = false } }, [id])
  return <div ref={box} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', background: 'radial-gradient(circle at 50% 80%, #1B2C6B, #07070D 75%)', flexShrink: 0 }}>
    {src && <img src={src} alt={animalOf(id)?.name ?? ''} draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} />}
  </div>
}

/** The chosen animal, alive: it breathes, its colours flow, and it turns when dragged. `call` goes up when it speaks. */
export function Creature({ id, size, call = 0, onPress }: { id: string; size: number; call?: number; onPress?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const app=useApp()
  onPress ??= ()=>{if(app?.data.sound && animalOf(id))callOf(animalOf(id)!)}
  const now = useRef({ id, call, onPress }); now.current = { id, call, onPress }
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let gone = false, end = () => {}
    void import('./creatureScene').then(({ creature }) => {
      const canvas = ref.current
      if (gone || !canvas) return
      const s = creature(canvas), u = s.uniforms
      s.resize(Math.round(Math.min(560, size * Math.min(1.6, devicePixelRatio || 1))))
      let shown = '', heard = now.current.call, frame = 0, last = performance.now(), visible = true, want = FRONT, held: { x: number; far: number } | null = null
      const tick = (t: number) => {
        frame = requestAnimationFrame(tick)
        const dt = Math.min(.05, (t - last) / 1000); last = t
        if (!visible) return
        if (now.current.id !== shown) { shown = now.current.id; const a = animalOf(shown); if (a) s.show(a); want = FRONT; u.turn.value = FRONT }
        if (now.current.call !== heard) { heard = now.current.call; want = FRONT; u.turn.value = FRONT; u.wake.value = reduced ? 0 : 1 }
        u.wake.value *= Math.exp(-dt * 2.4)

        if (!reduced) u.time.value += dt; else u.time.value = 1.4
        const sway = held || reduced ? 0 : Math.sin(u.time.value * .55) * .045
        u.turn.value += (want + sway - u.turn.value) * Math.min(1, dt * 5); u.nod.value = .1 + (reduced ? 0 : Math.sin(u.time.value * .8) * .04)
        s.draw()
      }
      const down = (e: PointerEvent) => { held = { x: e.clientX, far: 0 }; canvas.setPointerCapture(e.pointerId) }
      const move = (e: PointerEvent) => { if (!held) return; const d = e.clientX - held.x; held = { x: e.clientX, far: held.far + Math.abs(d) }; want += d * .012 }
      const up = (e: PointerEvent) => { const tap = held && held.far < 6 && e.type === 'pointerup'; held = null; if (tap) { want = FRONT; u.turn.value = FRONT; now.current.onPress?.() } }
      const spin = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !held && !reduced) want += Math.PI * 2 }
      canvas.addEventListener('pointerenter', spin); canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
      const watch = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting }); watch.observe(canvas)
      frame = requestAnimationFrame(tick)
      end = () => { cancelAnimationFrame(frame); watch.disconnect(); s.end() }
    }).catch(() => { if (!gone) setFailed(true) })
    return () => { gone = true; end() }
  }, [size, reduced])
  return failed ? <button type="button" aria-label="Play animal call" style={{background:"transparent",border:0,padding:0}} onClick={onPress}><Portrait id={id} size={size} /></button> : <canvas key={`${size}${reduced}`} ref={ref} role="img" aria-label={`${animalOf(id)?.name}. Drag to turn it.`} style={{ width: size, height: size, display: 'block', touchAction: 'pan-y', cursor: 'grab' }} />
}

/** The same still picture as an address, for places that draw their own images, such as the map. */
export function usePortrait(id?: string) {
  const [src, setSrc] = useState<string>()
  useEffect(() => { let here = true; setSrc(undefined); if (animalOf(id)) portrait(id!).then(s => { if (here) setSrc(s) }, () => {}); return () => { here = false } }, [id])
  return src
}
