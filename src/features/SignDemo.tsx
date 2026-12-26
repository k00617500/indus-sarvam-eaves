import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import Svg, { Circle, Ellipse, G, Path, Polyline } from 'react-native-svg'
import { formed, handAt, HAND, TRACE, type Sign } from '../core/signPhrases'
import { typicalHand, type Points } from '../core/signs'
import { useTheme } from '../design/theme'
import { Button, Row } from '../design/ui'
import { useReducedMotion } from '../motion/useReducedMotion'
import { HandArt } from './HandShape'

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
function DemoControls({ clock }: { clock: Clock }) {
  return <Row style={{ justifyContent: 'center' }}>
    {!clock.reduced && <Button icon={clock.running ? 'pause' : 'play'} label={clock.running ? 'Pause' : 'Play'} onPress={clock.toggle} />}
    {!clock.reduced && <Button label="Slow" selected={clock.slow} onPress={() => clock.setSlow(s => !s)} />}
    <Button icon="skip-forward" label="Step" onPress={clock.step} />
  </Row>
}

/** Shoulder to elbow to wrist. The elbow always hangs out and down, so it never jumps while the hand moves. */
function arm(sx: number, sy: number, wx: number, wy: number, out: number): string {
  const reach = Math.hypot(wx - sx, wy - sy) / 2, h = Math.min(50, Math.sqrt(Math.max(0, 65 * 65 - reach * reach)))
  return `${sx},${sy} ${((sx + wx) / 2 + out * h * .5).toFixed(1)},${((sy + wy) / 2 + h * .87).toFixed(1)} ${wx.toFixed(1)},${wy.toFixed(1)}`
}
/** The moving demo with its buttons. It keeps its own clock, so the rest of the page is not drawn again for every step. */
export function Demo({ sign, letter, size, mirror }: { sign?: Sign; letter: string; size: number; mirror?: boolean }) {
  const clock = useClock(sign ? sign.ms ?? 2400 : letter === 'J' || letter === 'Z' ? 4200 : 2800, sign?.id ?? letter)
  return <>
    <View style={{ flex: 1, minHeight: size, alignItems: 'center', justifyContent: 'center' }}>
      {sign ? <SignFigure sign={sign} t={clock.t} size={size} mirror={mirror} label={`A person signing ${sign.en}. ${sign.how}`} /> : <LetterFigure letter={letter} t={clock.t} size={size} mirror={mirror} label={`A hand forming the letter ${letter}`} />}
    </View>
    <DemoControls clock={clock} />
  </>
}
/** A calm figure that signs. `mirror` shows it the way a person sees themselves. */
export function SignFigure({ sign, t, size, mirror, label }: { sign: Sign; t: number; size: number; mirror?: boolean; label: string }) {
  const c = useTheme()
  const right = sign.right && handAt(sign.right, t, false, sign.hold), left = sign.left && handAt(sign.left, t, true, sign.right ? 9 : sign.hold)
  const sleeve = (p: Points | undefined, x: number, out: number) => {
    const line = p ? arm(x, 184, p[0]![0]!, p[0]![1]!, out) : `${x},184 ${x + out * 14},250 ${x + out * 12},322`
    return <G><Polyline points={line} fill="none" stroke={c.panel} strokeWidth={31} strokeLinecap="round" strokeLinejoin="round" /><Polyline points={line} fill="none" stroke={c.violet} strokeWidth={25} strokeLinecap="round" strokeLinejoin="round" /></G>
  }
  const hand = (p?: Points) => p && <HandArt points={p} size={HAND} fill={c.ink} edge={c.panel} tip={c.accent} />
  return <Svg width={size} height={size} viewBox="20 24 280 280" {...(label ? { accessibilityRole: 'image', accessibilityLabel: label } : { 'aria-hidden': true })}>
    <G transform={mirror ? 'translate(320 0) scale(-1 1)' : undefined}>
      <Path d="M92 330 V206 Q92 164 134 160 H186 Q228 164 228 206 V330 Z" fill={c.purple} fillOpacity={.55} />
      <Path d="M144 122 H176 V160 Q160 174 144 160 Z" fill={c.blue} fillOpacity={.75} />
      <Ellipse cx={160} cy={90} rx={37} ry={45} fill={c.blue} />
      <Circle cx={147} cy={86} r={3.2} fill={c.panel} /><Circle cx={173} cy={86} r={3.2} fill={c.panel} />
      <Path d="M151 111 Q160 117 169 111" stroke={c.panel} strokeWidth={3} strokeLinecap="round" fill="none" />
      {sleeve(left, 218, 1)}{hand(left)}{sleeve(right, 102, -1)}{hand(right)}
    </G>
  </Svg>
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
/** One letter forming on a hand. J and Z are then drawn in the air with a trail. */
function LetterFigure({ letter, t, size, mirror, label }: { letter: string; t: number; size: number; mirror?: boolean; label: string }) {
  const c = useTheme()
  const drawn = letter === 'J' || letter === 'Z' ? letter : null
  const goal = typicalHand(drawn ? (drawn === 'J' ? 'I' : 'D') : letter)!, { points, finger } = forming(goal, drawn ? t / .5 : t)
  const k = drawn ? ease((t - .52) / .46) : 0, flip = mirror ? -1 : 1, tip = drawn === 'J' ? 20 : 8
  // The path is as the signer sees it, so the other person sees it turned around.
  const path = drawn ? TRACE[drawn].map(([x, y]) => [-x, y] as const) : [], [mx, my] = drawn ? along(path, k) : [0, 0]
  const unit = size * (drawn ? .5 : .62), xs = goal.map(p => p[0]!), ys = goal.map(p => p[1]!), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2 + (drawn ? .22 : 0)
  const put = (x: number, y: number) => [size / 2 + (x - cx) * unit * flip, size / 2 + (y - cy) * unit] as const
  const placed = points.map(p => [...put(p[0]! + mx, p[1]! + my), p[2]!])
  const trail = drawn ? Array.from({ length: 41 }, (_, i) => along(path, k * i / 40)).map(([x, y]) => put(goal[tip]![0]! + x, goal[tip]![1]! + y).map(v => v.toFixed(1)).join(',')).join(' ') : ''
  return <View style={{ alignItems: 'center' }}><Svg width={size} height={size} accessibilityRole="image" accessibilityLabel={label}>
    <HandArt points={placed} size={unit} fill={c.ink} edge={c.panel} tip={c.accent} active={finger} />
    {!!trail && k > 0 && <Polyline points={trail} fill="none" stroke={c.accent} strokeWidth={size / 42} strokeLinecap="round" strokeLinejoin="round" />}
  </Svg></View>
}
