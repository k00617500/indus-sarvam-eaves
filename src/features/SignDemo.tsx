import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { PanResponder, Platform, View } from 'react-native'
import Svg, { Polyline } from 'react-native-svg'
import { boundsOf, type Drawn } from '../core/handModel'
import { formed, handAt, HAND, TRACE, type Sign } from '../core/signPhrases'
import { posed, shapeOfHand, type Item, type Pose, type Shape } from '../core/signLands'
import { typicalHand, type Points } from '../core/signs'
import { useTheme } from '../design/theme'
import { Button, IconButton, Row, T } from '../design/ui'
import { useReducedMotion } from '../motion/useReducedMotion'
import { Hands } from './Hands'

/** Someone else decides whether the demo plays: the camera practice, which keeps it going round. */
export interface Auto { on: boolean; set: (on: boolean) => void }
/** A clock from 0 to 1 that rests at the end before it starts again. Stands still when the person asked for less motion. */
function useClock(ms: number, key: string, still: boolean, stride: number, auto?: Auto) {
  const reduced = useReducedMotion()
  const [t, setT] = useState(still ? 1 : 0), [own, setOwn] = useState(!still), [slow, setSlow] = useState(false)
  const on = auto ? auto.on : own, setOn = auto ? auto.set : setOwn, led = !!auto
  const running = on && !reduced
  const place = useRef(0); place.current = t
  useEffect(() => { place.current = reduced || (still && !led) ? 1 : 0; setT(place.current); setOwn(!still) }, [key, reduced, still, led])
  useEffect(() => {
    if (!running) return
    const long = ms * (slow ? 1.7 : 1), began = Date.now() - (place.current < 1 ? place.current * long : 0)
    let frame = requestAnimationFrame(function tick() {
      setT(Math.min(1, ((Date.now() - began) % (long + 800)) / long))
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [running, slow, ms, key])
  return { t, running, slow, setSlow, toggle: () => { if (!reduced) setOn(!on) }, reduced, step: () => { setOn(false); setT(v => v >= 1 ? 0 : Math.min(1, v + stride)) } }
}
type Clock = ReturnType<typeof useClock>
function DemoControls({ clock, tight }: { clock: Clock; tight?: boolean }) {
  if (tight) return <Row style={{ justifyContent: 'center', gap: 6 }}>
    {!clock.reduced && <IconButton icon={clock.running ? 'pause' : 'play'} label={clock.running ? 'Pause' : 'Play'} onPress={clock.toggle} />}
    <IconButton icon="skip-forward" label="Step" onPress={clock.step} />
  </Row>
  return <Row style={{ justifyContent: 'center' }}>
    {!clock.reduced && <Button icon={clock.running ? 'pause' : 'play'} label={clock.running ? 'Pause' : 'Play'} onPress={clock.toggle} />}
    {!clock.reduced && <Button label="Slow" selected={clock.slow} onPress={() => clock.setSlow(s => !s)} />}
    <Button icon="skip-forward" label="Step" onPress={clock.step} />
  </Row>
}

/** Which way the forearm goes: towards an elbow that hangs out and down from the shoulder. */
function forearm(wrist: readonly number[], left: boolean): readonly [number, number, number] {
  const sx = left ? 218 : 102, sy = 184, out = left ? 1 : -1, dx = wrist[0]! - sx, dy = wrist[1]! - sy
  const h = Math.min(50, Math.sqrt(Math.max(0, 65 * 65 - (Math.hypot(dx, dy) / 2) ** 2)))
  const x = sx + dx / 2 + out * h * .5 - wrist[0]!, y = sy + dy / 2 + h * .87 - wrist[1]!, long = Math.hypot(x, y) || 1
  return [x / long, y / long, .25]
}
/** Both hands at one moment of a sign. */
function handsOf(sign: Sign, t: number): Drawn[] {
  const right = sign.right && handAt(sign.right, t, false, sign.hold), left = sign.left && handAt(sign.left, t, true, sign.right ? 9 : sign.hold)
  return [...(right ? [{ points: right, unit: HAND, tone: 'coral' as const, arm: forearm(right[0]!, false) }] : []), ...(left ? [{ points: left, unit: HAND, tone: 'blue' as const, arm: forearm(left[0]!, true) }] : [])]
}
/** Puts hands into the picture, turned around like a mirror when asked. */
const fit = (hands: readonly Drawn[], k: number, x: number, y: number, mirror?: boolean): Drawn[] => {
  const flip = mirror ? -1 : 1
  return hands.map(h => ({ ...h, unit: h.unit * k, points: h.points.map(p => [x + p[0]! * k * flip, y + p[1]! * k, p[2]!]), arm: h.arm && [h.arm[0] * flip, h.arm[1], h.arm[2]] }))
}

/** Turns hands around the upright middle of the picture, so every side can be seen. */
const spin = (hands: Drawn[], angle: number, middle: number): Drawn[] => {
  if (!angle) return hands
  const cos = Math.cos(angle), sin = Math.sin(angle)
  return hands.map(h => ({ ...h, points: h.points.map(p => { const x = p[0]! - middle, z = p[2]! * h.unit; return [middle + x * cos + z * sin, p[1]!, (z * cos - x * sin) / h.unit] }), arm: h.arm && [h.arm[0] * cos + h.arm[2] * sin, h.arm[1], h.arm[2] * cos - h.arm[0] * sin] }))
}

/** The moving demo with its buttons. It keeps its own clock, so the rest of the page is not drawn again for every step. */
export function Demo({ sign, shape, pose, spell, letter, spoken, width, height, mirror, tight, bare, auto }: { sign?: Sign; /** A word made of still shapes, one after the other. */ spell?: readonly Item[]; auto?: Auto; shape?: Shape; /** Turns the finished hand. */ pose?: Pose; letter: string; /** What a screen reader says instead of the answer. */ spoken?: string; width: number; height: number; mirror?: boolean; /** Small buttons, for a narrow panel. */ tight?: boolean; /** No buttons, when something else pauses it. */ bare?: boolean }) {
  const air = !shape && (letter === 'J' || letter === 'Z'), key = sign ? sign.id : (shape ?? '') + (pose ?? '') + letter
  const clock = useClock(sign ? sign.ms ?? 2400 : spell ? spell.length * 1700 : air ? 4200 : 2800, key, !sign && !air && !spell, spell ? 1 / spell.length : .125, auto)
  // Each letter of a word forms and then rests a moment.
  const n = spell?.length ?? 1, now = Math.min(n - 1, Math.floor(clock.t * n)), part = spell?.[now]
  const [angle, setAngle] = useState(0), began = useRef(0), held = useRef(0); held.current = angle
  useEffect(() => setAngle(0), [key])
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => { began.current = held.current },
    onPanResponderMove: (_, g) => setAngle(began.current + g.dx / 90),
    onPanResponderTerminationRequest: () => false,
  })).current
  return <>
    <View {...pan.panHandlers} style={[{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#0B0B0D', alignItems: 'center' }, Platform.OS === 'web' && ({ touchAction: 'pan-y', cursor: 'grab' } as object)]}>
      {sign ? <SignFigure sign={sign} t={clock.t} width={width} height={height} mirror={mirror} angle={angle} label={spoken ?? `Hands signing ${sign.en}. ${sign.how}`} /> : part ? <View><LetterFigure key={key + now} shape={part.shape} pose={part.pose} letter={part.label} t={Math.min(1, (clock.t * n - now) * 1.5)} width={width} height={height} mirror={mirror} angle={angle} label={spoken ?? `A hand spelling ${letter}, now ${part.label}`} /><View style={{ position: 'absolute', left: 14, top: 10 }}><T kind="title" color="#fff">{part.label}</T></View></View>
        : <LetterFigure key={key} shape={shape} pose={pose} letter={letter} t={clock.t} width={width} height={height} mirror={mirror} angle={angle} label={spoken ?? (shape?`Handshape ${letter}`:`A hand forming the letter ${letter}`)} />}
    </View>
    {!bare && <DemoControls clock={clock} tight={tight} />}
  </>
}
/** Only the hands, as large as the whole movement allows. `mirror` shows them the way a person sees themselves. */
export const SignFigure = memo(function SignFigure({ sign, t, width, height, mirror, close, angle = 0, label }: { sign: Sign; t: number; width: number; height: number; mirror?: boolean; angle?: number; /** Frames this moment only, not the whole movement. */ close?: boolean; label: string }) {
  const [l, top, r, b] = useMemo(() => {
    if (close) return boundsOf(handsOf(sign, t))
    const all = Array.from({ length: 13 }, (_, i) => boundsOf(handsOf(sign, i / 12)))
    return [Math.min(...all.map(x => x[0])), Math.min(...all.map(x => x[1])), Math.max(...all.map(x => x[2])), Math.max(...all.map(x => x[3]))] as const
  }, [sign, close ? t : 0])
  const k = Math.min(width / (r - l), height / (b - top), height / 72) * .96
  const hands = useMemo(() => spin(fit(handsOf(sign, t), k, width / 2 - (l + r) / 2 * k * (mirror ? -1 : 1), height / 2 - (top + b) / 2 * k, mirror), angle, width / 2), [angle, sign, t, k, width, height, mirror])
  return <Hands hands={hands} width={width} height={height} label={label} />
})

const ease = (k: number) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v) }
const RELAXED = formed('five')
/** The open hand turns the right way first, then each finger goes to its place, the little finger first and the thumb last. */
export function forming(goal: Points, t: number): { points: Points; finger: number } {
  const angle = (p: Points) => Math.atan2(p[9]![0]!, -p[9]![1]!), a = angle(goal), turn = ease(t / .2), cos = Math.cos(a * turn), sin = Math.sin(a * turn)
  const open = RELAXED.map(([x, y, z]) => [x! * cos - y! * sin, x! * sin + y! * cos, z!])
  const order = [4, 3, 2, 1, 0], points = open.map(p => [...p])
  let finger = -1
  for (const i of [0, 1, 5, 9, 13, 17]) points[i] = open[i]!.map((v, k) => v + (goal[i]![k]! - v) * turn)
  order.forEach((f, n) => {
    const raw = (t - .2 - n * .15) / .18, k = ease(raw), base = f * 4 + 1
    if (raw > 0 && raw < 1) finger = f
    for (const i of [base + 1, base + 2, base + 3]) points[i] = [0, 1, 2].map(j => points[base]![j]! + (open[i]![j]! - open[base]![j]!) * (1 - k) + (goal[i]![j]! - goal[base]![j]!) * k)
  })
  return { points, finger }
}
/** Where along a path of points a share of the way is. */
function along(path: readonly (readonly [number, number])[], k: number) {
  const at = Math.min(path.length - 1.0001, Math.max(0, k) * (path.length - 1)), i = Math.floor(at), a = path[i]!, b = path[i + 1]!
  return [a[0] + (b[0] - a[0]) * (at - i), a[1] + (b[1] - a[1]) * (at - i)] as const
}
/** One letter forming on a hand. J and Z are then drawn in the air with a trail. */
function LetterFigure({ shape, pose: turn, letter, t, width, height, mirror, angle, label }: { shape?: Shape; pose?: Pose; letter: string; t: number; width: number; height: number; mirror?: boolean; angle: number; label: string }) {
  const c = useTheme()
  const drawn = !shape && (letter === 'J' || letter === 'Z') ? letter : null
  const goal = useMemo(() => shape ? shapeOfHand(shape) : typicalHand(drawn ? (drawn === 'J' ? 'I' : 'D') : letter)!, [letter,shape])
  const k = drawn ? ease((t - .52) / .46) : 0, flip = mirror ? -1 : 1, tip = drawn === 'J' ? 20 : 8
  // The path is as the signer sees it, so the other person sees it turned around.
  const path = drawn ? TRACE[drawn].map(([x, y]) => [-x, y] as const) : [], [mx, my] = drawn ? along(path, k) : [0, 0]
  const pose = (at: number, x: number, y: number): Drawn => ({ points: posed(forming(goal, at).points, turn).map(p => [p[0]! + x, p[1]! + y, p[2]!]), unit: 1, tone: 'coral' })
  const [l, top, r, b] = useMemo(() => {
    const all = [...[0, .2, .5, .8, 1].map(at => boundsOf([pose(at, 0, 0)])), ...path.map(([x, y]) => boundsOf([pose(1, x, y)]))]
    return [Math.min(...all.map(x => x[0])), Math.min(...all.map(x => x[1])), Math.max(...all.map(x => x[2])), Math.max(...all.map(x => x[3]))] as const
  }, [letter])
  const unit = Math.min(width / (r - l), height / (b - top)) * .94, ox = width / 2 - (l + r) / 2 * unit * flip, oy = height / 2 - (top + b) / 2 * unit
  const hands = useMemo(() => spin(fit([pose(drawn ? t / .5 : t, mx, my)], unit, ox, oy, mirror), angle, width / 2), [angle, letter, t, unit, ox, oy, mirror])
  const trail = drawn ? Array.from({ length: 41 }, (_, i) => along(path, k * i / 40)).map(([x, y]) => `${(ox + (goal[tip]![0]! + x) * unit * flip).toFixed(1)},${(oy + (goal[tip]![1]! + y) * unit).toFixed(1)}`).join(' ') : ''
  return <View style={{ width, height }}>
    <Hands hands={hands} width={width} height={height} label={label} />
    {!!trail && k > 0 && !angle && <Svg width={width} height={height} aria-hidden style={{ position: 'absolute', left: 0, top: 0 }}><Polyline points={trail} fill="none" stroke={c.accent} strokeWidth={Math.max(4, height / 50)} strokeLinecap="round" strokeLinejoin="round" /></Svg>}
  </View>
}
