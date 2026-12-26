import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { fleshed, framed, type Frame } from '../core/handBody'
import { formed, handsAt, TRACE, type Sign } from '../core/signPhrases'
import { typicalHand, type Points } from '../core/signs'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, Row, T } from '../design/ui'
import { useReducedMotion } from '../motion/useReducedMotion'
import type { StageHand } from './HandShape'
import { HandStage, HandStill } from './HandStage'

/** A clock from 0 to 1 that rests at the end before it starts again. Stands still when the person asked for less motion. */
function useClock(ms: number, key: string) {
  const reduced = useReducedMotion()
  const [t, setT] = useState(0), [on, setOn] = useState(true), [slow, setSlow] = useState(false)
  const running = on && !reduced
  const place = useRef(0); place.current = t
  useEffect(() => { place.current = reduced ? 1 : 0; setT(place.current); setOn(true) }, [key, reduced])
  useEffect(() => {
    if (!running) return
    const long = ms * (slow ? 1.7 : 1), began = Date.now() - (place.current < 1 ? place.current * long : 0)
    let frame = requestAnimationFrame(function tick() {
      setT(Math.min(1, ((Date.now() - began) % (long + 800)) / long))
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [running, slow, ms, key])
  return { t, running, slow, setSlow, toggle: () => { if (!reduced) setOn(o => !o) }, reduced, step: () => { setOn(false); setT(v => v >= 1 ? 0 : Math.min(1, v + .125)) } }
}
type Clock = ReturnType<typeof useClock>
function DemoControls({ clock, tight }: { clock: Clock; tight: boolean }) {
  const c = useTheme(), play = clock.running ? 'Pause' : 'Play'
  const small = (label: string, art: ReactNode, press: () => void, on?: boolean) => <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={press}
    style={{ flex: 1, maxWidth: 44, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : c.pane }}>{art}</Pressable>
  if (tight) return <Row style={{ justifyContent: 'center', flexWrap: 'nowrap', gap: 4 }}>
    {!clock.reduced && small(play, <Glyph name={clock.running ? 'pause' : 'play'} size={18} color={c.ink} />, clock.toggle)}
    {!clock.reduced && small('Slow', <T kind="small" color={clock.slow ? c.bg : c.ink}>Slow</T>, () => clock.setSlow(s => !s), clock.slow)}
    {small('Step', <Glyph name="skip-forward" size={18} color={c.ink} />, clock.step)}
  </Row>
  return <Row style={{ justifyContent: 'center' }}>
    {!clock.reduced && <Button icon={clock.running ? 'pause' : 'play'} label={play} onPress={clock.toggle} />}
    {!clock.reduced && <Button label="Slow" selected={clock.slow} onPress={() => clock.setSlow(s => !s)} />}
    <Button icon="skip-forward" label="Step" onPress={clock.step} />
  </Row>
}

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
type Moment = { hands: StageHand[]; trail?: (readonly [number, number])[] }
const flipped = (p: Points, middle: number): Points => p.map(([x, y, z]) => [2 * middle - x!, y!, z!])
const MOMENTS = Array.from({ length: 21 }, (_, i) => i / 20)
/** What is on the stage at any moment, and the frame that holds all of it. */
function scriptOf(sign: Sign | undefined, letter: string, mirror?: boolean): { at: (t: number) => Moment; frame: (t: number) => Frame } {
  if (sign) {
    const at = (t: number): Moment => ({ hands: handsAt(sign, t).map(h => ({ points: mirror ? flipped(h.points, 160) : h.points, tone: h.left ? 1 : 0 })) })
    const frame = framed(MOMENTS.flatMap(t => at(t).hands.map(h => h.points)))
    return { at, frame: () => frame }
  }
  const drawn = letter === 'J' || letter === 'Z' ? letter : null, goal = typicalHand(drawn ? (drawn === 'J' ? 'I' : 'D') : letter)!, tip = fleshed(goal).joints[drawn === 'J' ? 20 : 8]!
  // The path is as the signer sees it, so the other person sees it turned around.
  const path = drawn ? TRACE[drawn].map(([x, y]) => [-x, y] as const) : [], turn = ([x, y]: readonly [number, number]) => [mirror ? -x : x, y] as const
  const at = (t: number): Moment => {
    const { points } = forming(goal, drawn ? t / .5 : t), k = drawn ? ease((t - .52) / .46) : 0, [mx, my] = drawn ? along(path, k) : [0, 0]
    const moved = points.map(p => [p[0]! + mx, p[1]! + my, p[2]!])
    return { hands: [{ points: mirror ? flipped(moved, 0) : moved, tone: 0 }], trail: k > 0 ? Array.from({ length: 41 }, (_, i) => along(path, k * i / 40)).map(([x, y]) => turn([tip[0] + x, tip[1] + y])) : undefined }
  }
  const whole = framed(MOMENTS.map(t => at(t).hands[0]!.points)), end = drawn ? whole : framed([at(1).hands[0]!.points], .1)
  // A letter comes closer while it forms, so the finished shape is large.
  const near = (a: number, b: number, k: number) => a + (b - a) * k
  return { at, frame: t => { const k = ease((t - .25) / .75); return { x: near(whole.x, end.x, k), y: near(whole.y, end.y, k), wide: near(whole.wide, end.wide, k), tall: near(whole.tall, end.tall, k) } } }
}
/** The moving hands with their buttons. They keep their own clock, so the rest of the page is not drawn again for every step. */
export function Demo({ sign, letter, width, height, mirror, tight = false }: { sign?: Sign; letter: string; width: number; height: number; mirror?: boolean; tight?: boolean }) {
  const name = (sign?.id ?? letter) + (mirror ? ' mirror' : '')
  const clock = useClock(sign ? sign.ms ?? 2400 : letter === 'J' || letter === 'Z' ? 4200 : 2800, sign?.id ?? letter)
  const script = useMemo(() => scriptOf(sign, letter, mirror), [name]), { hands, trail } = useMemo(() => script.at(clock.t), [script, clock.t])
  return <>
    <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}>
      <HandStage name={name} hands={hands} trail={trail} frame={script.frame(clock.t)} width={width} height={height} label={sign ? `Hands signing ${sign.en}. ${sign.how}` : `A hand forming the letter ${letter}.`} />
      {sign?.near && <T kind="small" center>{sign.near}</T>}
    </View>
    <DemoControls clock={clock} tight={tight} />
  </>
}
/** A still picture of a letter or sign for the list. */
export function SignStill({ sign, letter, size }: { sign?: Sign; letter: string; size: number }) {
  const { hands, frame } = useMemo(() => {
    const hands: StageHand[] = sign ? handsAt(sign, .7).map(h => ({ points: h.points, tone: h.left ? 1 : 0 })) : [{ points: typicalHand(letter === 'J' ? 'I' : letter === 'Z' ? 'D' : letter)!, tone: 0 }]
    return { hands, frame: framed(hands.map(h => h.points), .1) }
  }, [sign, letter])
  return <HandStill name={sign?.id ?? letter} hands={hands} frame={frame} size={size} />
}
