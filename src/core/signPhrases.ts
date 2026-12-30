import type { Scene } from '../content/scenes'
import type { Points } from './signs'

/**
 * American Sign Language for everyday scenes, drawn as two moving hands.
 * Sizes are for a picture of 320 by 320, seen from the front: the signer's right hand is on the left.
 */
type V = readonly [number, number, number]
/** Bend of a finger: at the knuckle and in the two joints after it, in degrees. */
type Bend = readonly [number, number]
const OPEN: Bend = [0, 4], FIST: Bend = [82, 95], HALF: Bend = [28, 42], REACH: Bend = [48, 28], BENT: Bend = [75, 8]
const THUMBS = {
  out: [[.31, -.24, 0], [.46, -.35, 0], [.58, -.45, 0]], side: [[.29, -.26, -.04], [.31, -.4, -.05], [.3, -.53, -.06]],
  across: [[.22, -.26, -.14], [.08, -.35, -.27], [-.07, -.38, -.29]], beside: [[.29, -.26, -.06], [.31, -.42, -.1], [.27, -.55, -.12]], tuck: [[.24, -.28, -.12], [.17, -.43, -.22], [.12, -.57, -.27]],
  up: [[.33, -.27, -.02], [.51, -.31, -.02], [.67, -.34, -.02]], meet: [[.27, -.24, -.12], [.27, -.38, -.27], [0, 0, 0]], touch: [[.29, -.24, -.12], [.3, -.38, -.25], [0, 0, 0]],
} as const satisfies Record<string, readonly V[]>
interface Form { thumb: keyof typeof THUMBS; fingers: readonly [Bend, Bend, Bend, Bend]; wide?: number }
const all = (b: Bend): Form['fingers'] => [b, b, b, b]
export const FORMS = {
  pair: { thumb: 'across', fingers: [OPEN, OPEN, FIST, FIST], wide: 1 },
  four: { thumb: 'across', fingers: all(OPEN), wide: 1 },
  flat: { thumb: 'side', fingers: all(OPEN) }, five: { thumb: 'out', fingers: all(OPEN), wide: 1 }, claw: { thumb: 'out', fingers: all(HALF), wide: 1 },
  bent: { thumb: 'side', fingers: all(BENT) }, fist: { thumb: 'across', fingers: all(FIST) }, a: { thumb: 'beside', fingers: all(FIST) }, flick: { thumb: 'touch', fingers: [REACH, FIST, FIST, FIST] }, thumb: { thumb: 'up', fingers: all(FIST) }, t: { thumb: 'tuck', fingers: all(FIST) },
  e: { thumb: 'across', fingers: all([30, 100]) }, pinch: { thumb: 'meet', fingers: all(REACH) }, c: { thumb: 'out', fingers: all([22, 45]) },
  point: { thumb: 'across', fingers: [OPEN, FIST, FIST, FIST] }, two: { thumb: 'across', fingers: [OPEN, OPEN, FIST, FIST] }, three: { thumb: 'out', fingers: [OPEN, OPEN, FIST, FIST], wide: .5 },
  hook: { thumb: 'across', fingers: [[0, 90], FIST, FIST, FIST] },
  nine: { thumb: 'beside', fingers: all(FIST) },
  snap: { thumb: 'meet', fingers: [REACH, REACH, FIST, FIST] }, w: { thumb: 'across', fingers: [OPEN, OPEN, OPEN, FIST], wide: 1 }, l: { thumb: 'out', fingers: [OPEN, FIST, FIST, FIST] },
  r: { thumb: 'across', fingers: [OPEN, OPEN, FIST, FIST], wide: -1 }, y: { thumb: 'out', fingers: [FIST, FIST, FIST, OPEN], wide: 1 }, fly: { thumb: 'out', fingers: [OPEN, FIST, FIST, OPEN], wide: .6 },
  middle: { thumb: 'out', fingers: [OPEN, [55, 12], OPEN, OPEN], wide: 1 }, pinky: { thumb: 'across', fingers: [FIST, FIST, FIST, OPEN] },
  trio: { thumb: 'across', fingers: [OPEN, OPEN, OPEN, FIST] }, horns: { thumb: 'across', fingers: [OPEN, FIST, FIST, OPEN], wide: .5 }, hooks: { thumb: 'across', fingers: [[0, 90], [0, 90], FIST, FIST], wide: 1 }, last: { thumb: 'across', fingers: [FIST, FIST, OPEN, OPEN] },
  ok: { thumb: 'touch', fingers: [REACH, OPEN, OPEN, OPEN], wide: .7 }, lean: { thumb: 'out', fingers: [[98, 24], FIST, FIST, FIST] }, fold: { thumb: 'side', fingers: all([98, 24]) },
  seven: { thumb: 'across', fingers: [OPEN, OPEN, FIST, OPEN], wide: 1 }, eight: { thumb: 'across', fingers: [OPEN, FIST, OPEN, OPEN], wide: 1 },
} as const satisfies Record<string, Form>
export type FormName = keyof typeof FORMS

const KNUCKLES: readonly V[] = [[.2, -.5, 0], [.05, -.54, 0], [-.09, -.51, 0], [-.22, -.44, 0]]
const LENGTHS = [[.21, .13, .1], [.23, .15, .11], [.21, .14, .1], [.16, .1, .09]] as const
const SPREAD = [12, 2, -8, -20], CLOSE = [1, 0, -1, -3], rad = Math.PI / 180
/** The 21 points of a right hand with its palm to the viewer and its fingers up. The wrist is at zero. */
export function formed(name: FormName): Points {
  // ISL 9 is a sideways closed hand with the thumb pointing down.
  if (name === 'nine') return formed('a').map(([x,y,z]) => [y!,x!,z!])
  const f: Form = FORMS[name], wide = f.wide ?? 0
  const fingers = f.fingers.map(([knuckle, rest], i) => {
    const lean = (wide < 0 ? [-7, 8, -1, -3][i]! : CLOSE[i]! + (SPREAD[i]! - CLOSE[i]!) * wide) * rad
    let [x, y, z] = KNUCKLES[i]!, bend = 0
    return [[x, y, z], ...LENGTHS[i]!.map((l, j) => { bend += (j ? (j === 1 ? rest : rest * .6) : knuckle) * rad; x += l * Math.cos(bend) * Math.sin(lean); y -= l * Math.cos(bend) * Math.cos(lean); z -= l * Math.sin(bend); return [x, y, z] })]
  })
  const thumb: (readonly number[])[] = [...THUMBS[f.thumb]]
  if (f.thumb === 'touch') thumb[2] = fingers[0]![3]!.map((v, k) => v + [.02, .06, -.02][k]!)
  if (f.thumb === 'meet') { const a = fingers[0]![3]!, b = fingers[1]![3]!; thumb[2] = a.map((v, k) => (v + b[k]!) / 2 + [.03, .05, -.02][k]!) }
  return [[0, 0, 0], [.17, -.12, -.02], ...thumb, ...fingers.flat()]
}
const MADE = Object.fromEntries((Object.keys(FORMS) as FormName[]).map(n => [n, formed(n)])) as Record<FormName, Points>

/** One moment: when (0 to 1), where, which hand shape, then roll to the middle, yaw and pitch in degrees. */
export type Key = readonly [t: number, x: number, y: number, form: FormName, roll?: number, yaw?: number, pitch?: number]
export type Move = 'out' | 'circle' | 'side' | 'slide' | 'left' | 'right' | 'wiggle' | 'nod' | 'tap' | 'up' | 'down' | 'still' | 'change'
/** What the camera looks for in the main hand: index to little finger, 1 is straight, 0 is folded, c is curved, b is bent below the fingers beside it, o meets the thumb, x is either. O is all fingertips together. */
export interface Look { from: string; to?: string; move: Move }
export interface Sign { id: string; scene: Scene; en: string; how: string; right?: readonly Key[]; left?: readonly Key[]; /** The point of the hand that is placed. 9 is its middle, 8 and 12 are fingertips. */ hold?: number; ms?: number; look: Look; /** Where on the body it happens. The demo shows only hands, so this is written beside them. */ near?: string }

export const circle = (x: number, y: number, r: number, form: FormName, roll = 0, yaw = 0, pitch = 0, turns = 2): Key[] =>
  Array.from({ length: turns * 8 + 1 }, (_, i) => { const a = i / 8 * 2 * Math.PI; return [i / (turns * 8), x - Math.sin(a) * r, y - Math.cos(a) * r, form, roll, yaw, pitch] })
/** Goes from one pose to another and back, a few times. */
export const between = (a: readonly [number, number, FormName, number?, number?, number?], b: typeof a, times = 2): Key[] =>
  Array.from({ length: times * 2 + 1 }, (_, i) => [i / (times * 2), ...(i % 2 ? b : a)])
export const still = (x: number, y: number, form: FormName, roll = 0, yaw = 0, pitch = 0): Key[] => [[0, x, y, form, roll, yaw, pitch]]
/** The other hand held flat in front, palm up. */
export const PALM = still(178, 226, 'flat', 84, 0, -62)

export const SIGNS: readonly Sign[] = [
  { id: 'hello', near: 'At your forehead', scene: 'greet', en: 'Hello', how: 'Touch the side of your forehead with a flat hand, then move it away from your head.', hold: 12, right: [[0, 134, 62, 'flat', 38], [.25, 134, 62, 'flat', 38], [.7, 66, 60, 'flat', 8], [1, 66, 60, 'flat', 8]], look: { from: '1111', move: 'out' } },
  { id: 'thanks', near: 'From your lips', scene: 'greet', en: 'Thank you', how: 'Touch your lips with flat fingers, then bring the hand forward and a little down.', hold: 12, right: [[0, 154, 114, 'flat', 22, 180], [.25, 154, 114, 'flat', 22, 180], [.75, 130, 172, 'flat', 12, 180, 58], [1, 130, 172, 'flat', 12, 180, 58]], look: { from: '1111', move: 'out' } },
  { id: 'please', near: 'On your chest', scene: 'greet', en: 'Please', how: 'Lay a flat hand on your chest and move it in a circle.', right: circle(158, 206, 15, 'flat', 72, 180), look: { from: '1111', move: 'circle' } },
  { id: 'sorry', near: 'On your chest', scene: 'greet', en: 'Sorry', how: 'Make a fist with your thumb at its side. Move it in a circle on your chest.', right: circle(158, 206, 15, 'a', 60, 180), look: { from: '0000', move: 'circle' } },
  { id: 'yes', scene: 'greet', en: 'Yes', how: 'Make a fist and nod it, like a head saying yes.', right: between([92, 172, 'fist'], [92, 188, 'fist', 0, 0, 48], 3), look: { from: '0000', move: 'nod' } },
  { id: 'no', scene: 'greet', en: 'No', how: 'Snap your first two fingers down onto your thumb, twice.', right: between([92, 170, 'three', 0, -38], [92, 174, 'snap', 0, -38], 2), look: { from: '11xx', to: 'O', move: 'change' } },
  { id: 'name', scene: 'greet', en: 'Name', how: 'Two fingers out on each hand. Tap one pair across the other, twice.', hold: 7, right: between([156, 182, 'two', 78], [160, 200, 'two', 78]), left: still(166, 212, 'two', 72), look: { from: '1100', move: 'tap' } },
  { id: 'bye', scene: 'greet', en: 'Goodbye', how: 'Open your hand and wave.', hold: 0, right: between([92, 184, 'five', -16], [92, 184, 'five', 18], 3), look: { from: '1111', move: 'side' } },

  { id: 'where', scene: 'way', en: 'Where?', how: 'Point one finger up and shake it from side to side. Raise a question with your eyebrows.', right: between([84, 160, 'point', -14], [98, 160, 'point', 14], 3), look: { from: '1000', move: 'side' } },
  { id: 'here', scene: 'way', en: 'Here', how: 'Hold both hands palm up in front of you and move them in small circles.', right: circle(104, 218, 11, 'flat', 40, 0, -62), left: circle(216, 218, 11, 'flat', 40, 0, -62), look: { from: '1111', move: 'circle' } },
  { id: 'left', scene: 'way', en: 'Left', how: 'Make an L with your left hand and move it to your left.', left: [[0, 206, 182, 'l'], [.2, 206, 182, 'l'], [.8, 268, 182, 'l'], [1, 268, 182, 'l']], look: { from: '1000', move: 'left' } },
  { id: 'right', scene: 'way', en: 'Right', how: 'Cross two fingers for an R and move the hand to your right.', right: [[0, 114, 182, 'r'], [.2, 114, 182, 'r'], [.8, 52, 182, 'r'], [1, 52, 182, 'r']], look: { from: '1100', move: 'right' } },
  { id: 'stop', scene: 'way', en: 'Stop', how: 'Bring the edge of one flat hand down onto the other palm.', right: [[0, 132, 142, 'flat', 38, 72], [.25, 132, 142, 'flat', 38, 72], [.5, 150, 206, 'flat', 52, 72], [1, 150, 206, 'flat', 52, 72]], left: PALM, ms: 1700, look: { from: '1111', move: 'down' } },

  { id: 'car', scene: 'ride', en: 'Car', how: 'Hold a steering wheel with both fists and turn it a little each way.', right: between([112, 188, 'fist', 26, 180], [112, 212, 'fist', 26, 180]), left: between([208, 212, 'fist', 26, 180], [208, 188, 'fist', 26, 180]), look: { from: '0000', move: 'tap' } },
  { id: 'train', scene: 'ride', en: 'Train', how: 'Lay two fingers across two fingers and slide them back and forth, like a track.', hold: 7, right: between([146, 200, 'two', 66], [176, 200, 'two', 66]), left: still(162, 212, 'two', 74), look: { from: '1100', move: 'side' } },
  { id: 'plane', scene: 'ride', en: 'Airplane', how: 'Thumb, index and little finger out, palm down. Move the hand forward a little, back, and forward again.', right: between([112, 152, 'fly', -24, 0, 42], [92, 132, 'fly', -24, 0, 42]), look: { from: '1001', move: 'tap' } },

  { id: 'money', scene: 'market', en: 'Money', how: 'Bring your fingertips together and tap the back of that hand on your other palm.', right: between([150, 186, 'pinch', 58, 150], [156, 208, 'pinch', 58, 150]), left: PALM, look: { from: 'O', move: 'tap' } },
  { id: 'many', scene: 'market', en: 'Many', how: 'Hold both fists palm up, then open them wide as they move out.', right: [[0, 112, 216, 'fist', 10, 180, 40], [.25, 112, 216, 'fist', 10, 180, 40], [.65, 106, 176, 'five', 0, 180, 20], [1, 106, 176, 'five', 0, 180, 20]], left: [[0, 208, 216, 'fist', 10, 180, 40], [.25, 208, 216, 'fist', 10, 180, 40], [.65, 214, 176, 'five', 0, 180, 20], [1, 214, 176, 'five', 0, 180, 20]], look: { from: '0000', to: '1111', move: 'change' } },
  { id: 'more', scene: 'market', en: 'More', how: 'Bring the fingertips of each hand together, then tap both hands together, twice.', hold: 8, right: between([136, 200, 'pinch', 74], [156, 200, 'pinch', 74]), left: between([184, 200, 'pinch', 74], [164, 200, 'pinch', 74]), look: { from: 'O', move: 'tap' } },
  { id: 'want', scene: 'market', en: 'Want', how: 'Hold open hands out, palms up, and pull them towards you as the fingers curl.', right: [[0, 104, 186, 'five', 6, 180, 48], [.25, 104, 186, 'five', 6, 180, 48], [.7, 116, 222, 'claw', 6, 180, 48], [1, 116, 222, 'claw', 6, 180, 48]], left: [[0, 216, 186, 'five', 6, 180, 48], [.25, 216, 186, 'five', 6, 180, 48], [.7, 204, 222, 'claw', 6, 180, 48], [1, 204, 222, 'claw', 6, 180, 48]], look: { from: '1111', to: 'cccc', move: 'down' } },

  { id: 'eat', near: 'At your mouth', scene: 'food', en: 'Eat', how: 'Bring your fingertips together and move them to your mouth, as if holding food.', hold: 8, right: between([126, 132, 'pinch', 46, 150], [151, 114, 'pinch', 52, 150]), look: { from: 'O', move: 'tap' } },
  { id: 'drink', near: 'At your mouth', scene: 'food', en: 'Drink', how: 'Shape a cup with your hand and tip it at your mouth.', hold: 8, right: [[0, 132, 132, 'c', 4, 62], [.25, 132, 132, 'c', 4, 62], [.65, 146, 104, 'c', 44, 62], [1, 146, 104, 'c', 44, 62]], look: { from: 'cccc', move: 'up' } },
  { id: 'water', near: 'At your lips', scene: 'food', en: 'Water', how: 'Hold three fingers up for a W and touch your lips with the index finger, twice.', hold: 8, right: between([126, 122, 'w', 24, 48], [148, 114, 'w', 28, 48]), look: { from: '1110', move: 'tap' } },
  { id: 'good', near: 'From your lips to your palm', scene: 'food', en: 'Good', how: 'Touch your lips with flat fingers, then lower the hand onto your other palm.', hold: 12, right: [[0, 154, 114, 'flat', 22, 180], [.25, 154, 114, 'flat', 22, 180], [.7, 186, 212, 'flat', 58, 180, 40], [1, 186, 212, 'flat', 58, 180, 40]], left: PALM, look: { from: '1111', move: 'down' } },

  { id: 'toilet', scene: 'stay', en: 'Toilet', how: 'Tuck your thumb between two fingers for a T and shake the hand from side to side.', right: between([82, 168, 't', -8], [98, 168, 't', 8], 3), look: { from: '0000', move: 'side' } },
  { id: 'home', near: 'On your cheek', scene: 'stay', en: 'Home', how: 'Bring your fingertips together. Touch your cheek near the mouth, then again near the ear.', hold: 8, right: [[0, 140, 112, 'pinch', 46, 150], [.3, 140, 112, 'pinch', 46, 150], [.45, 122, 110, 'pinch', 42, 150], [.6, 127, 92, 'pinch', 40, 150], [1, 127, 92, 'pinch', 40, 150]], look: { from: 'O', move: 'out' } },
  { id: 'sleep', near: 'In front of your face', scene: 'stay', en: 'Sleep', how: 'Pass an open hand down over your face as your fingers close.', right: [[0, 152, 74, 'five', 14, 180], [.2, 152, 74, 'five', 14, 180], [.75, 150, 138, 'pinch', 22, 180], [1, 150, 138, 'pinch', 22, 180]], look: { from: '1111', to: 'O', move: 'change' } },

  { id: 'wait', scene: 'follow', en: 'Wait', how: 'Hold both open hands up to one side, palms up, and wiggle your fingers.', right: between([146, 202, 'five', 12, 180, 38], [146, 202, 'claw', 12, 180, 38], 4), left: between([232, 186, 'claw', 12, 180, 38], [232, 186, 'five', 12, 180, 38], 4), look: { from: 'xxxx', move: 'wiggle' } },
  { id: 'again', scene: 'follow', en: 'Again', how: 'Turn a bent hand over so its fingertips land in your other palm.', hold: 12, right: [[0, 112, 186, 'bent', 70, 0, -58], [.25, 112, 186, 'bent', 70, 0, -58], [.7, 172, 220, 'bent', 78, 0, 58], [1, 172, 220, 'bent', 78, 0, 58]], left: PALM, look: { from: 'cccc', move: 'slide' } },
  { id: 'slow', scene: 'follow', en: 'Slow', how: 'Hold one arm in front of you. Slide your other hand slowly from the back of the wrist up the forearm.', hold: 12, right: [[0, 192, 214, 'flat', 58, 0, 30], [.15, 192, 214, 'flat', 58, 0, 30], [.75, 226, 226, 'flat', 58, 0, 30], [1, 226, 226, 'flat', 58, 0, 30]], left: still(160, 214, 'flat', 74, 0, 40), ms: 3000, look: { from: '1111', move: 'slide' } },
  { id: 'understand', near: 'Near your forehead', scene: 'follow', en: 'Understand', how: 'Near your forehead, touch your index finger to your thumb, then flick it up.', right: [[0, 112, 72, 'flick', 14, 180], [.45, 112, 72, 'flick', 14, 180], [.55, 112, 68, 'point', 14, 180], [1, 112, 68, 'point', 14, 180]], ms: 1700, look: { from: 'o000', to: '1000', move: 'change' } },
  { id: 'sit', scene: 'follow', en: 'Sit', how: 'Lower two bent fingers onto two fingers of your other hand, like legs on a bench.', hold: 7, right: [[0, 150, 168, 'two', 66, 0, 24], [.25, 150, 168, 'two', 66, 0, 24], [.6, 164, 200, 'two', 66, 0, 24], [1, 164, 200, 'two', 66, 0, 24]], left: still(166, 214, 'two', 76), look: { from: '1100', move: 'down' } },

  { id: 'help', scene: 'help', en: 'Help', how: 'Set a thumbs-up on your flat palm and lift both hands together.', right: [[0, 158, 206, 'thumb', -84], [.25, 158, 206, 'thumb', -84], [.7, 158, 164, 'thumb', -84], [1, 158, 164, 'thumb', -84]], left: [[0, 178, 234, 'flat', 84, 0, -62], [.25, 178, 234, 'flat', 84, 0, -62], [.7, 178, 192, 'flat', 84, 0, -62], [1, 178, 192, 'flat', 84, 0, -62]], look: { from: '0000', move: 'up' } },
  { id: 'emergency', scene: 'help', en: 'Emergency', how: 'Curl your fingers for an E and shake the hand from side to side.', right: between([78, 160, 'e', -6], [102, 160, 'e', 6], 3), look: { from: '0000', move: 'side' } },
  { id: 'pain', scene: 'help', en: 'It hurts', how: 'Point both index fingers at each other and jab them together. Do it near where it hurts.', hold: 8, right: between([130, 200, 'point', 82], [152, 200, 'point', 82]), left: between([190, 200, 'point', 82], [168, 200, 'point', 82]), look: { from: '1000', move: 'tap' } },
  { id: 'sick', near: 'Forehead and stomach', scene: 'help', en: 'Sick', how: 'Touch your forehead with one middle finger and your stomach with the other.', hold: 12, right: between([118, 76, 'middle', 34, 160], [138, 64, 'middle', 34, 160]), left: between([190, 238, 'middle', 66, 160], [178, 234, 'middle', 66, 160]), look: { from: 'xbxx', move: 'tap' } },
  { id: 'doctor', near: 'On your wrist', scene: 'help', en: 'Doctor', how: 'Tap the inside of your wrist with your fingertips, as if feeling a pulse.', hold: 12, right: between([204, 196, 'bent', 78, 0, 58], [206, 222, 'bent', 78, 0, 58]), left: still(176, 230, 'flat', 78, 0, -58), look: { from: 'cccc', move: 'tap' } },
  { id: 'police', near: 'Upper left chest', scene: 'help', en: 'Police', how: 'Shape a C and tap it twice on your upper left chest, where a badge sits.', right: between([170, 172, 'c', 26, 60], [190, 186, 'c', 26, 60]), look: { from: 'cccc', move: 'tap' } },
  { id: 'fire', scene: 'help', en: 'Fire', how: 'Move both open hands up and down in turn and wiggle your fingers like flames.', right: between([116, 206, 'claw', 6, 180], [116, 168, 'five', 6, 180]), left: between([204, 168, 'five', 6, 180], [204, 206, 'claw', 6, 180]), look: { from: 'xxxx', move: 'tap' } },
  { id: 'call', near: 'Ear to mouth', scene: 'help', en: 'Call', how: 'Put your thumb by your ear and your little finger by your mouth, like a phone.', right: [[0, 92, 120, 'y', -122, 150], [.4, 112, 108, 'y', -122, 150], [1, 112, 108, 'y', -122, 150]], look: { from: '0001', move: 'still' } },
]
export const signOf = (id: string) => SIGNS.find(s => s.id === id)

/** Turns a hand: yaw, then roll, then pitch. The other hand is the same thing in a mirror. */
export function turned(p: Points, roll: number, yaw: number, pitch: number, left: boolean): Points {
  const [cy, sy, cr, sr, cp, sp] = [yaw, roll, pitch].flatMap(a => [Math.cos(a * rad), Math.sin(a * rad)]) as [number, number, number, number, number, number]
  return p.map(([x0, y0, z0]) => {
    const x1 = x0! * cy + z0! * sy, z1 = z0! * cy - x0! * sy, x2 = x1 * cr - y0! * sr, y2 = x1 * sr + y0! * cr
    return [left ? -x2 : x2, y2 * cp - z1 * sp, y2 * sp + z1 * cp]
  })
}
export const blend = (a: Points, b: Points, k: number): Points => a.map((p, i) => p.map((v, j) => v + (b[i]![j]! - v) * k))
const ease = (k: number) => k * k * (3 - 2 * k)
/** Length from wrist to fingertips in the picture. */
export const HAND = 58
/** Where every point of a hand is at a moment of the sign, in picture units. */
export function handAt(keys: readonly Key[], t: number, left: boolean, hold = 9): Points {
  const next = keys.findIndex(k => k[0] >= t), b = keys[next < 0 ? keys.length - 1 : next]!, a = keys[Math.max(0, (next < 0 ? keys.length : next) - 1)]!
  const k = b[0] > a[0] ? ease(Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])))) : 1, mix = (i: 1 | 2 | 4 | 5 | 6) => (a[i] ?? 0) + ((b[i] ?? 0) - (a[i] ?? 0)) * k
  const p = turned(blend(MADE[a[3]], MADE[b[3]], k), mix(4), mix(5), mix(6), left), at = p[hold]!
  return p.map(q => [mix(1) + (q[0]! - at[0]!) * HAND, mix(2) + (q[1]! - at[1]!) * HAND, q[2]!])
}

/** Both hands of a sign at a moment, the signer's right hand first, with depth in the same units as the picture. */
export const handsAt = (sign: Sign, t: number): { points: Points; left: boolean }[] => ([[sign.right, false, sign.hold], [sign.left, true, sign.right ? 9 : sign.hold]] as const)
  .flatMap(([keys, left, hold]) => keys ? [{ left, points: handAt(keys, t, left, hold).map(([x, y, z]) => [x!, y!, z! * HAND]) }] : [])

/** One look at the main hand: its shape, where its wrist is, and how long it is, both in heights of the picture. */
export interface Glimpse { at: number; hand: Points; x: number; y: number; size: number }
const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!)
/** Whether the four fingers are straight or folded, or O when the fingertips meet the thumb. */
export function fits(p: Points, want: string): boolean {
  const palm = far(p[0]!, p[9]!) || 1
  if (want === 'O') return far(p[4]!, p[8]!) / palm < .55 && far(p[0]!, p[8]!) / far(p[0]!, p[5]!) > 1.05
  return [...want].every((w, i) => { if (w === 'x') return true; const reach = (f: number) => far(p[0]!, p[8 + f * 4]!) / (far(p[0]!, p[5 + f * 4]!) || 1), long = reach(i); if (w === 'o') return far(p[4]!, p[8 + i * 4]!) / palm < .55; if (w === 'c') return long > 1.02 && long < 1.8; if (w === 'b') return long < Math.min(reach(i - 1), reach(i + 1)) - .1; return w === '1' ? long > 1.42 : long < 1.5 })
}
/** Where a path turns back by more than `least`, as places in the list. */
export function turns(v: readonly number[], least: number): number[] {
  let far = 0, way = 0
  const out: number[] = []
  v.forEach((x, i) => {
    const d = x - v[far]!
    if (!way) { if (Math.abs(d) > least) { way = Math.sign(d); far = i } return }
    if (d * way > 0) far = i
    else if (Math.abs(d) > least) { out.push(far); way = -way; far = i }
  })
  return out
}
const span = (v: readonly number[]) => Math.max(...v) - Math.min(...v)
/** Takes out jumpy pictures, so they do not count as a movement: the middle one of each three. A slow phone sees too few pictures of each movement for that, so there only a lone jump goes, one that the pictures before and after it do not share. */
const calm = (v: readonly number[], at: readonly number[]) => {
  const slow = at.length > 1 && (at[at.length - 1]! - at[0]!) / (at.length - 1) > 90
  return v.map((x, i) => {
    if (!i || i === v.length - 1) return x
    const a = v[i - 1]!, b = v[i + 1]!
    if (!slow) return [a, x, b].sort((p, q) => p - q)[1]!
    return Math.min(Math.abs(x - a), Math.abs(x - b)) > .2 && Math.abs(a - b) < .15 ? (a + b) / 2 : x
  })
}
interface Path { x: number[]; y: number[]; at: number[] }
/** The path of one point of the hand, in hand lengths. */
function path(g: readonly Glimpse[], i: number): Path {
  const size = g.reduce((s, x) => s + x.size, 0) / g.length || 1
  const at = g.map(q => q.at)
  return { x: calm(g.map(q => (q.x + q.hand[i]![0]! * q.size) / size), at), y: calm(g.map(q => (q.y + q.hand[i]![1]! * q.size) / size), at), at }
}
/** Whether the hand stays put from one place in the list for a while. */
function rests(p: Path, from: number, ms: number, within: number): boolean {
  for (let k = from; k < p.at.length; k++) { if (Math.hypot(p.x[k]! - p.x[from]!, p.y[k]! - p.y[from]!) > within) return false; if (p.at[k]! - p.at[from]! >= ms) return k - from >= 2 }
  return false
}
/** Whether the hand has stood still up to now. It starts from the last picture that is old enough, so it works at any number of pictures a second. */
function settled(p: Path, ms: number, within: number): boolean {
  const now = p.at[p.at.length - 1]!, from = p.at.findLastIndex(t => t <= now - ms)
  return from >= 0 && rests(p, from, ms, within)
}
/** From a rest to a rest: how far the hand went. A hand that only comes into view or leaves has no rest at the start or at the end. */
function trips(p: Path): (readonly [number, number])[] {
  const n = p.at.length - 1
  if (!settled(p, 180, .16)) return []
  return p.at.flatMap((t, i) => p.at[n]! - t > 500 && rests(p, i, 230, .13) ? [[p.x[n]! - p.x[i]!, p.y[n]! - p.y[i]!] as const] : [])
}
/** How long the camera looks back, in milliseconds. Long enough to copy the slow demo. */
export const WINDOW = 3800
/** Whether the last moments show the shape and the movement of a sign. It cannot tell where the hand touches. */
export function shows(all: readonly Glimpse[], look: Look): { shape: boolean; done: boolean } {
  const end = all[all.length - 1]?.at ?? 0
  const is = (x: Glimpse) => fits(x.hand, look.from) || !!look.to && fits(x.hand, look.to)
  const last = all.slice(-6), shape = last.length > 0 && last.filter(is).length / last.length > .5
  return { shape, done: shape && !!all.length && is(all[all.length - 1]!) && [2200, WINDOW].some(ms => { const g = all.filter(x => x.at > end - ms); return g.length >= 8 && end - g[0]!.at >= 450 && g.filter(is).length / g.length >= .6 && moved(g, look) }) }
}
/** How far two groups of pictures differ in the most changed finger or in the pinch, in palm lengths. */
function apart(a: readonly Glimpse[], b: readonly Glimpse[]): number {
  const mean = (g: readonly Glimpse[], from: number, to: number) => g.reduce((sum, x) => sum + far(x.hand[from]!, x.hand[to]!) / (far(x.hand[0]!, x.hand[9]!) || 1), 0) / (g.length || 1)
  return a.length && b.length ? Math.max(...[[0, 8], [0, 12], [0, 16], [0, 20], [4, 8]].map(([f, t]) => Math.abs(mean(a, f!, t!) - mean(b, f!, t!)))) : 0
}
function moved(g: readonly Glimpse[], look: Look): boolean {
  const p = path(g, 9), tip = path(g, 8), end = p.at[p.at.length - 1]!
  /** How long a shape was seen, up to a place in the list or after it. */
  const held = (want: string, from: number, to: number) => { let ms = 0; for (let i = Math.max(1, from); i < to; i++) if (fits(g[i]!.hand, want) && fits(g[i - 1]!.hand, want)) ms += Math.min(150, g[i]!.at - g[i - 1]!.at); return ms }
  const go = (test: (dx: number, dy: number) => boolean) => (!look.to || fits(g[g.length - 1]!.hand, look.to)) && [p, tip].some(q => trips(q).some(([dx, dy]) => test(dx, dy)))
  switch (look.move) {
    case 'out': return go((dx, dy) => Math.hypot(dx, dy) > .36)
    case 'slide': return go(dx => Math.abs(dx) > .4)
    case 'left': return go(dx => dx > .4)
    case 'right': return go(dx => dx < -.4)
    case 'up': return go((_, dy) => dy < -.32)
    case 'down': return go((_, dy) => dy > .32)
    case 'side': return turns(tip.x, .25).length >= 2
    case 'tap': return [p, tip].some(q => turns(q.x, .25).length >= 2 || turns(q.y, .25).length >= 2)
    // A nod is in the wrist, so the knuckles move against it.
    case 'nod': return turns(calm(g.map(({ hand }) => Math.atan2(hand[9]![2]!, Math.hypot(hand[9]![0]!, hand[9]![1]!))), p.at), .24).length >= 2
    // All four fingers together, against the usual size of the palm, so the shake of one point hardly counts.
    case 'wiggle': { const palm = g.reduce((sum, x) => sum + far(x.hand[0]!, x.hand[9]!), 0) / g.length || 1; return turns(calm(g.map(x => [8, 12, 16, 20].reduce((sum, tip) => sum + far(x.hand[0]!, x.hand[tip]!), 0) / 4 / palm), p.at), .22).length >= 3 }
    case 'still': { const from = p.at.findIndex(t => t >= end - 1100); return end - p.at[0]! > 1100 && span(p.x.slice(from)) < .2 && span(p.y.slice(from)) < .2 }
    // A shaky picture of a still hand can fit both shapes in turn, so the two shapes must also be clearly apart on average.
    case 'change': return apart(g.filter(x => fits(x.hand, look.from)), g.filter(x => fits(x.hand, look.to!))) > .3 && g.some((_, i) => i > 0 && fits(g[i]!.hand, look.to!) && held(look.from, 0, i) >= 180 && held(look.to!, i, g.length) >= 90 && !(fits(g[i]!.hand, look.from) && g.slice(0, i).every(x => fits(x.hand, look.to!))))
    case 'circle': {
      const cx = (Math.max(...p.x) + Math.min(...p.x)) / 2, cy = (Math.max(...p.y) + Math.min(...p.y)) / 2
      if (span(p.x) < .28 || span(p.y) < .28) return false
      let around = 0
      for (let i = 1; i < p.x.length; i++) { let d = Math.atan2(p.y[i]! - cy, p.x[i]! - cx) - Math.atan2(p.y[i - 1]! - cy, p.x[i - 1]! - cx); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; around += d }
      return Math.abs(around) > 5
    }
  }
}
/** J and Z are drawn in the air: a little finger that goes down and hooks up, or an index finger that zigzags. Either hand may draw them. */
export function draws(all: readonly Glimpse[], letter: 'J' | 'Z'): { shape: boolean; done: boolean } {
  const end = all[all.length - 1]?.at ?? 0, g = all.filter(x => x.at > end - WINDOW), want = letter === 'J' ? '0001' : '1000'
  const shape = g.length > 0 && g.slice(-6).filter(x => fits(x.hand, want)).length >= 3
  if (!shape || !fits(g[g.length - 1]!.hand, want) || g.length < 8 || g.filter(x => fits(x.hand, want)).length / g.length < .6) return { shape, done: false }
  const p = path(g, letter === 'J' ? 20 : 8)
  const starts = p.at.flatMap((t, i) => end - t > 400 && rests(p, i, 160, .13) ? [i] : [])
  return { shape, done: starts.some(s => {
    const x = p.x.slice(s), y = p.y.slice(s), low = y.indexOf(Math.max(...y)), deep = y[low]! - y[0]!
    if (letter === 'J') {
      const half = y.findIndex(v => v - y[0]! > deep * .5)
      return deep > .35 && Math.abs(x[half]! - x[0]!) < .15 && Math.abs(x[x.length - 1]! - x[half]!) > .18 && y[low]! - y[y.length - 1]! > .06 && y[low]! - y[y.length - 1]! < deep * .6 && settled(p, 330, .08)
    }
    const [a, b] = turns(x, .2)
    return a !== undefined && b !== undefined && y[b]! - y[a]! > .2 && Math.abs(y[a]! - y[0]!) < .2 && Math.abs(x[x.length - 1]! - x[b]!) > .2
  }) }
}
/** Follows each hand from picture to picture by where it is, because the tracker can call two hands by the same side. */
export function follow(tracks: readonly (readonly Glimpse[])[], hands: readonly Glimpse[], now: number): Glimpse[][] {
  const live = tracks.filter(t => now - t[t.length - 1]!.at < 300)
  // The closest pair is matched first, so a hand that is lost for one picture does not take over the other one.
  const pairs = live.flatMap((t, track) => { const last = t[t.length - 1]!; return hands.map((h, hand) => ({ track, hand, gap: Math.hypot(h.x - last.x, h.y - last.y) / last.size })) }).filter(p => p.gap < .8).sort((a, b) => a.gap - b.gap)
  const mine = new Map<number, number>(), used = new Set<number>()
  for (const { track, hand } of pairs) if (!mine.has(track) && !used.has(hand)) { mine.set(track, hand); used.add(hand) }
  const kept = live.map((t, i) => { const recent = t.filter(g => g.at > now - WINDOW), hand = mine.get(i); return hand === undefined ? recent : [...recent, hands[hand]!] })
  return [...kept, ...hands.filter((_, i) => !used.has(i)).map(h => [h])].filter(t => t.length)
}
/** The path of the fingertip for J and Z, as shares of a hand length from where it starts. */
export const TRACE: Record<'J' | 'Z', readonly (readonly [number, number])[]> = {
  J: [[0, 0], [0, .2], [0, .42], [-.05, .56], [-.17, .62], [-.29, .56], [-.33, .44]],
  Z: [[0, 0], [.2, 0], [.42, 0], [.21, .24], [0, .48], [.21, .48], [.42, .48]],
}
