import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { checkShape, checkTouch, type Verdict } from '../core/handCheck'
import type { Item } from '../core/signLands'
import { draws, follow, shows, type Glimpse } from '../core/signPhrases'
import { fingerOff, readSign, SURE } from '../core/signs'
import { useTheme } from '../design/theme'

/** What the hands should do. `letter` is an ASL letter, which the letter model reads. */
export type Goal = Partial<Pick<Item, 'shape' | 'pose' | 'air' | 'sign' | 'touch' | 'spell'>> & { letter?: string; /** The hands taught beside this one. */ others?: readonly Item[] }
/** How long the right shape must be held, in milliseconds. A miss drains at half the speed, so one shaky picture does not start it over. */
const HOLD = 750
/** How long "well done" stays before the next one comes. */
const REST = 1800

const readLetter = (hands: readonly Glimpse[], letter: string): Verdict => {
  if (hands.length > 1) return { ok: false, tip: 'Show one hand for a letter.' }
  const h = hands[0]
  if (!h) return { ok: false, tip: 'Show your hand to the camera.' }
  const best = readSign(h.hand)[0]!, ok = best.letter === letter && best.share >= SURE, off = fingerOff(h.hand, letter)
  return { ok, tip: off ? `Check your ${off}.` : best.letter === letter ? 'Almost. Hold your hand straight to the camera.' : `This looks more like ${best.letter}.` }
}
/** Either hand may make a still shape. The one that is closest to right decides what is said. */
const readShape = (hands: readonly Glimpse[], { shape, pose }: Pick<Item, 'shape' | 'pose'>, others?: readonly Item[]): Verdict => {
  if (!hands.length) return { ok: false, tip: 'Show your hand to the camera.' }
  const facing = !!pose && pose[0] === 0 && pose[1] === 180, reads = hands.map(h => checkShape(h.hand, shape!, pose, facing, others))
  return reads.find(v => v.ok) ?? reads[0]!
}

interface Run { fill: number; part: number; tracks: Glimpse[][]; over: boolean; at: number; seen: number; slow: number; tip: string; since: number }
const START: Run = { fill: 0, part: 0, tracks: [], over: false, at: 0, seen: 0, slow: 0, tip: '', since: 0 }

/** The camera check of one letter, shape or sign. `won` is called once for each `id`. Nothing is checked while it is paused. */
export function useSignCheck(id: string, goal: Goal, { lefty, paused, won }: { lefty: boolean; paused: boolean; won: () => void }) {
  const run = useRef<Run>({ ...START }), [seen, setSeen] = useState({ fill: 0, tip: '', part: 0 })
  const reset = () => { run.current = { ...START }; setSeen({ fill: 0, tip: '', part: 0 }) }
  useEffect(reset, [id])
  const look = (seenHands: readonly Glimpse[], at: number) => {
    const r = run.current
    if (r.over || paused) return
    // Everything is written for a right hand, so a left hand is turned around before it is checked.
    const hands = lefty ? seenHands.map(h => ({ ...h, x: -h.x, hand: h.hand.map(([x, y, z]) => [-x!, y!, z!]) })) : seenHands
    // A quick hand can be missing from a picture or two, so that alone does not start the sign again.
    if (hands.length) r.seen = at
    else if (r.at && at - r.seen < 300) { r.at = at; return }
    if (!hands.length || at - r.at > 1500) { r.fill = 0; r.tracks = []; r.at = 0 }
    const passed = r.at ? Math.min(300, at - r.at) : 0
    r.at = at
    // A movement needs several pictures a second. Pictures this far apart, many times in a row, cannot show one.
    r.slow = passed >= 300 ? r.slow + 1 : 0
    const add = (by: number, most = 1) => { r.fill = Math.max(0, by > 0 ? Math.max(r.fill, Math.min(most, r.fill + by)) : r.fill + by) }
    const { sign, touch, spell } = goal, air = goal.air ?? (goal.letter === 'J' || goal.letter === 'Z' ? goal.letter : undefined)
    let tip: string
    if (air || (sign && !touch)) {
      r.tracks = follow(r.tracks, hands, at)
      // Only hands that are in this picture can finish a sign.
      const reads = r.tracks.filter(t => t[t.length - 1]!.at === at).map(t => air ? draws(t, air) : shows(t, sign!.look))
      const two = !!sign?.left && !!sign.right, shape = reads.some(x => x.shape), done = (!two || hands.length === 2) && reads.some(x => x.done)
      if (done) r.fill = Math.max(.5, r.fill)
      add(passed / (done ? 400 : shape ? 800 : -600), done ? 1 : .5)
      if (!done && r.fill > .5) r.fill = .5
      tip = r.slow > 6 ? 'This device is too slow to check movement. Tap Next to go on.' : two && hands.length < 2 ? 'Show both hands.' : done ? 'That is the movement.' : !hands.length ? 'Show your hands to the camera.' : !shape ? 'Start with the hand shape.' : sign?.look.move === 'still' ? 'Good hand shape. Hold it still.' : 'Good hand shape. Now make the movement.'
    } else {
      const read = touch ? checkTouch(hands, touch) : goal.letter ? readLetter(hands, goal.letter) : readShape(hands, spell ? spell[r.part]! : goal, goal.others)
      add(passed / HOLD * (read.ok ? 1 : -.5))
      tip = read.ok ? 'Good. Hold it.' : read.tip
      if (spell && r.fill >= 1 && r.part < spell.length - 1) { r.part++; r.fill = 0; tip = 'Good. Now this letter.' }
      if (spell) tip = `${spell[r.part]!.label}: ${tip}`
    }
    // A tip has to last a moment before it is shown, so the words do not flicker.
    if (tip !== r.tip) { r.tip = tip; r.since = at }
    const fill = Math.round((spell ? (r.part + r.fill) / spell.length : r.fill) * 20) / 20, part = r.part
    setSeen(old => { const text = !old.tip || at - r.since > 350 ? tip : old.tip; return old.fill === fill && old.tip === text && old.part === part ? old : { fill, tip: text, part } })
    if (r.fill >= 1) { r.over = true; won() }
  }
  return { ...seen, look, reset }
}

/** With the camera on both hands are busy, so after a right answer the next one comes by itself, until the person pauses. */
export function useAutoNext(on: boolean, next: () => void) {
  const forward = useRef(next); forward.current = next
  useEffect(() => { if (!on) return; const wait = setTimeout(() => forward.current(), REST); return () => clearTimeout(wait) }, [on])
}

export function Ring({ value, done }: { value: number; done: boolean }) {
  const c = useTheme(), r = 19, round = 2 * Math.PI * r
  return <View accessibilityRole="progressbar" accessibilityLabel="How much of the sign is done" accessibilityValue={{ min: 0, max: 100, now: done ? 100 : Math.round(value * 100) }}>
    <Svg width={46} height={46}><Circle cx={23} cy={23} r={r} stroke={c.rim} strokeWidth={5} fill="none" /><Circle cx={23} cy={23} r={r} stroke={c.accent} strokeWidth={5} fill={done ? c.tint : 'none'} strokeLinecap="round" strokeDasharray={`${round * (done ? 1 : value)} ${round}`} opacity={value > 0 || done ? 1 : 0} transform="rotate(-90 23 23)" /></Svg>
  </View>
}
