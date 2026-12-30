import { between, circle, PALM, still, type FormName, type Key, type Look, type Sign } from './signPhrases'

/**
 * Everyday words in the sign languages of the world, as moving hands.
 * Most were read from SignPuddle, the dictionaries that signers write in SignWriting; the number is the entry. The rest follow a written description.
 * A sign is here only when its hand shape, place and movement were all clear. American signs are never used to fill a gap.
 */
export interface Word { label: string; how: string; sign: Sign; /** Words of one country that look nearly the same share this, so the quiz never offers both. */ like?: string }
type At = readonly [x: number, y: number, form: FormName, roll?: number, yaw?: number, pitch?: number]
type Motion = Pick<Sign, 'right' | 'left' | 'look' | 'near' | 'hold' | 'ms'> & { like?: string }

/** Rests at the start, moves, and rests at the end. */
const go = (a: At, b: At): Key[] => [[0, ...a], [.25, ...a], [.7, ...b], [1, ...b]]
const via = (a: At, b: At, c: At): Key[] => [[0, ...a], [.2, ...a], [.42, ...b], [.6, ...b], [.85, ...c], [1, ...c]]
/** The same path for the other hand, on the other side of the body. */
const twin = (keys: readonly Key[]): Key[] => keys.map(([t, x, ...rest]) => [t, 320 - x, ...rest])
const both = (keys: readonly Key[]) => ({ right: keys, left: twin(keys) })
const word = (land: string, label: string, how: string, { like, ...motion }: Motion): Word => ({ label, how, like, sign: { id: `${land}-${label.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')}`, scene: 'greet', en: label, how, ...motion } })
const see = (from: string, move: Look['move'], to?: string): Look => ({ from, move, to })

// Movements that several languages share, each used only where that language's own source shows it.
const LIPS: Motion = { like: 'lips', near: 'From your lips', hold: 12, right: go([154, 114, 'flat', 16, 180], [130, 168, 'flat', 12, 180, 56]), look: see('1111', 'out') }
const TWO_LIPS: Motion = { near: 'From your chin', hold: 12, ...both(go([148, 122, 'flat', 38, 180], [112, 172, 'flat', 18, 180, 56])), look: see('1111', 'out') }
const MOUTH: Motion = { near: 'At your mouth', hold: 8, right: between([124, 134, 'pinch', 46, 150], [150, 114, 'pinch', 52, 150]), look: see('O', 'tap') }
const RUB_FLAT: Motion = { near: 'On your chest', right: circle(158, 206, 15, 'flat', 72, 180), look: see('1111', 'circle') }
const RUB_FIST: Motion = { near: 'On your chest', right: circle(158, 206, 15, 'a', 60, 180), look: see('0000', 'circle') }
const NOD: Motion = { right: between([92, 172, 'fist'], [92, 188, 'fist', 0, 0, 48], 3), look: see('0000', 'nod') }
const WAVE: Motion = { hold: 0, right: between([92, 184, 'five', -16], [92, 184, 'five', 18], 3), look: see('1111', 'side') }
const WAG: Motion = { hold: 0, right: between([92, 184, 'point', -16], [92, 184, 'point', 16], 3), look: see('1000', 'side') }
const THUMB: Motion = { right: still(100, 180, 'thumb', 90, 180), look: see('0000', 'still'), ms: 1800 }
const CLASP: Motion = { right: between([146, 186, 'flat', 70, 120], [154, 204, 'flat', 70, 120]), left: between([176, 190, 'flat', 70, 120], [168, 208, 'flat', 70, 120]), look: see('xxxx', 'tap') }
const HEART: Motion = { near: 'Crossed on your chest', right: still(178, 196, 'flat', 48, 180), left: still(142, 196, 'flat', 48, 180), look: see('1111', 'still'), ms: 1800 }
const FISTS: Motion = { near: 'Crossed on your chest', right: still(178, 196, 'fist', 48, 180), left: still(142, 196, 'fist', 48, 180), look: see('0000', 'still'), ms: 1800 }
const W_LIPS: Motion = { near: 'At your lips', hold: 8, right: between([126, 124, 'w', 24, 48], [148, 114, 'w', 28, 48]), look: see('1110', 'tap') }
const EAR_CHIN = (form: 'point' | 'two'): Motion => ({ near: 'From your ear to your chin', hold: 8, right: via([116, 92, form, 34, 160], [128, 126, form, 48, 160], [146, 128, form, 54, 160]), look: see(form === 'two' ? '1100' : '1000', 'out') })
const ME: Motion = { near: 'On your chest', hold: 8, right: between([136, 184, 'point', 70, 180, -30], [156, 196, 'point', 70, 180, -30]), look: see('1000', 'tap') }
const YOU: Motion = { hold: 8, right: go([116, 170, 'point', 6, 0, 10], [104, 204, 'point', 0, 0, 68]), look: see('1xxx', 'out') }
const OK_OUT: Motion = { right: go([112, 164, 'ok', 8], [88, 186, 'ok', 0, 0, 20]), look: see('o111', 'out') }
const PRAY: Motion = { ms: 2600, right: [[0, 122, 184, 'flat', 8, 96], [.3, 151, 184, 'flat', 8, 96], [1, 151, 184, 'flat', 8, 96]], left: [[0, 198, 184, 'flat', 8, 96], [.3, 169, 184, 'flat', 8, 96], [1, 169, 184, 'flat', 8, 96]], look: see('1111', 'still') }
const CIRCLE_ON_HAND = (left: Key[]): Motion => ({ right: circle(166, 204, 13, 'flat', 72, 0, 34), left, look: see('1111', 'circle') })
/** Fingertips closed at the mouth or face that open as the hand moves out. */
const BLOOM = (near: string, to: At): Motion => ({ near, hold: 9, right: go([146, 124, 'pinch', 40, 180], to), look: see('O', 'change', '1111') })

const PHRASES: Record<string, readonly Word[]> = {
  in: [
    word('in', 'Hello', 'Open your hand and wave.', WAVE),
    word('in', 'Thank you', 'Place your fingertips on your lips, then move the hand outward.', LIPS),
    word('in', 'Please', 'Move your open hand in a circle over your chest.', RUB_FLAT),
    word('in', 'Yes', 'Make a fist and nod it.', NOD),
    word('in', 'No', 'Make a fist and shake it from side to side.', { hold: 0, right: between([92, 184, 'fist', -20], [92, 184, 'fist', 20], 3), look: see('0000', 'side') }),
    word('in', 'Eat', 'Bring your closed fingertips to your mouth, as if holding food.', MOUTH),
    word('in', 'Drink', 'Shape a C with your hand and tip it at your mouth, like a cup.', { near: 'At your mouth', hold: 8, right: go([132, 132, 'c', 4, 62], [146, 104, 'c', 44, 62]), look: see('cccc', 'up') }),
  ],
  // ph 844, 683, 254, 337, 421, 685, 217, 151, 163, 602, 389, 66
  ph: [
    word('ph', 'Hi', 'Hold two fingers at your temple, then move the hand out and raise only your little finger.', { near: 'From your temple', right: go([128, 78, 'two', 40, 180], [84, 92, 'pinky']), look: see('1100', 'change', '0001') }),
    word('ph', 'Thank you', 'Touch your chin with both flat hands, then bring them forward.', TWO_LIPS),
    word('ph', 'Please', 'Lay a flat hand on your chest and move it in a circle.', RUB_FLAT),
    word('ph', 'Sorry', 'Make a fist and move it in a circle on your chest.', RUB_FIST),
    word('ph', 'Yes', 'Stretch out your thumb and little finger and nod the hand.', { right: between([92, 172, 'y'], [92, 188, 'y', 0, 0, 48], 3), look: see('0001', 'nod') }),
    word('ph', 'No', 'Snap your first two fingers down onto your thumb.', { right: between([92, 170, 'three', 0, -38], [92, 174, 'snap', 0, -38], 2), look: see('11xx', 'change', 'O') }),
    word('ph', 'Help', 'Set two fingers of one hand on your flat palm and lift both hands together.', { hold: 0, right: go([146, 200, 'two', 58, 40], [146, 156, 'two', 58, 40]), left: go([178, 234, 'flat', 84, 0, -62], [178, 190, 'flat', 84, 0, -62]), look: see('11xx', 'up') }),
    word('ph', 'Good', 'Touch your chin with a flat hand, then lower it onto your other palm.', { like: 'lips', near: 'From your chin to your palm', hold: 12, right: go([154, 118, 'flat', 22, 180], [186, 212, 'flat', 58, 180, 40]), left: PALM, look: see('1111', 'down') }),
    word('ph', 'Water', 'Hold three fingers up and touch your chin with them, twice.', W_LIPS),
    word('ph', 'Eat', 'Bring your closed fingertips to your mouth, twice.', MOUTH),
    word('ph', 'Friend', 'Hook your index fingers together. Swap which one is on top and hook them again.', { hold: 8, right: between([152, 192, 'hook', 62, 180], [160, 206, 'hook', 62, 0]), left: between([168, 206, 'hook', 62, 0], [160, 192, 'hook', 62, 180]), look: see('x000', 'tap') }),
    word('ph', 'Love', 'Cross both fists on your chest.', FISTS),
  ],
  // gb 414, 267, 254, 504, 124, 258, 834, 477, 604
  gb: [
    word('gb', 'Hello', 'Open your hand with the palm out and sweep it to your side in a small curve.', { right: [[0, 112, 150, 'five', 14], [.2, 112, 150, 'five', 14], [.45, 88, 136, 'five', -4], [.75, 62, 152, 'five', -24], [1, 62, 152, 'five', -24]], look: see('1111', 'slide') }),
    word('gb', 'Please, thank you', 'Touch your chin with flat fingers, then bring the hand forward. The same sign means both.', LIPS),
    word('gb', 'Sorry', 'Make a fist and move it in a circle on your chest.', RUB_FIST),
    word('gb', 'Yes', 'Make a fist and nod it.', NOD),
    word('gb', 'No', 'Close your first two fingers onto your thumb as the hand moves down.', { right: go([92, 160, 'three', 24, -20], [92, 182, 'snap', 24, -20]), look: see('11xx', 'change', 'O') }),
    word('gb', 'Help', 'Set a fist with its thumb up on your flat palm and move both hands forward together.', { right: go([158, 186, 'thumb', 90, 180], [158, 214, 'thumb', 90, 180]), left: go([178, 212, 'flat', 84, 0, -62], [178, 240, 'flat', 84, 0, -62]), look: see('0000', 'out') }),
    word('gb', 'Good', 'Make a fist and point your thumb up.', THUMB),
    word('gb', 'Eat', 'Bring your closed fingertips to your mouth, twice.', MOUTH),
    word('gb', 'Friend', 'Clasp your two hands together, like a handshake with yourself.', CLASP),
  ],
  // au 13, 7, 23
  au: [
    word('au', 'Hi', 'Hold up an open hand and move it out to your side in a small curve.', { right: [[0, 110, 168, 'five', 8], [.2, 110, 168, 'five', 8], [.45, 96, 146, 'five', -2], [.75, 64, 144, 'five', -14], [1, 64, 144, 'five', -14]], look: see('1111', 'slide') }),
    word('au', 'Know', 'Make a fist with your thumb out and touch your temple with the thumb.', { near: 'At your temple', hold: 4, right: between([106, 80, 'thumb', 12, 180], [126, 74, 'thumb', 12, 180]), look: see('0000', 'tap') }),
    word('au', 'Brother', 'Put the knuckles of both fists together and rub them up and down.', { right: between([148, 188, 'fist', 78, 180], [148, 208, 'fist', 78, 180]), left: between([172, 208, 'fist', 78, 180], [172, 188, 'fist', 78, 180]), look: see('0000', 'tap') }),
  ],
  // nz 21, 8
  nz: [
    word('nz', 'Sign', 'Open both hands and circle them in turn, one after the other.', { right: circle(108, 188, 18, 'five', 0, 60), left: circle(212, 188, 18, 'five', 0, 60).map((k, i, all) => { const o = all[(i + 4) % (all.length - 1)]!; return [k[0], 424 - o[1], o[2], 'five', 0, 60] as Key }), look: see('1111', 'circle') }),
    word('nz', 'New', 'Brush the back of your fingers across your open palm and away.', { hold: 12, right: go([150, 214, 'bent', 40, 180, 30], [212, 192, 'bent', 40, 180, 30]), left: PALM, look: see('xxxx', 'slide') }),
  ],
  // ie 8, 11
  ie: [word('ie', 'Me', 'Point to yourself and touch your chest.', ME), word('ie', 'Deaf', 'Touch your ear with your index finger, then your chin.', EAR_CHIN('point'))],
  // de 388, 2242, 2422, 2224, 944, 845, 2412, 2380, 2026, 2227
  de: [
    word('de', 'Hello', 'Open your hand and move it from side to side.', WAVE),
    word('de', 'Thank you', 'Touch your chin with flat fingers, then bring the hand forward.', LIPS),
    word('de', 'Please', 'Bring your flat palms together in front of your chest.', PRAY),
    word('de', 'Sorry', 'Rub one flat hand in a circle on the back of the other.', CIRCLE_ON_HAND(still(170, 220, 'flat', 76, 0, 40))),
    word('de', 'Yes', 'Stretch out your thumb and little finger and nod the hand, twice.', { right: between([92, 172, 'y', 0, 40], [92, 188, 'y', 0, 40, 48], 3), look: see('0001', 'nod') }),
    word('de', 'Help', 'Hold up both fists with the thumbs up and move them forward in a curve.', { ...both(go([124, 182, 'thumb', 90, 180], [118, 214, 'thumb', 90, 180])), look: see('0000', 'out') }),
    word('de', 'Good', 'Touch your index finger to your thumb, spread the others and move the hand forward.', OK_OUT),
    word('de', 'Water', 'Hold three fingers up and touch your lips with them, twice.', W_LIPS),
    word('de', 'Eat', 'Bring your closed fingertips to your mouth, twice.', MOUTH),
    word('de', 'Love', 'Cross both fists on your chest.', FISTS),
  ],
  // fr 1422, 1423, 842, 365, 914, 625, 594, 550, 527, 1238
  fr: [
    word('fr', 'Good day', 'Touch your chin with flat fingers, then bring the hand forward.', LIPS),
    word('fr', 'Thank you', 'Touch your chin with a slanted flat hand, then bring it well forward and down.', { ...LIPS, right: go([150, 118, 'flat', 42, 180], [116, 184, 'flat', 30, 180, 60]) }),
    word('fr', 'Sorry', 'Rub one flat hand in a circle on your other palm.', CIRCLE_ON_HAND(still(178, 224, 'flat', 84, 0, -62))),
    word('fr', 'Yes', 'Touch your index finger to your thumb, spread the others and turn the hand at the wrist.', { hold: 0, right: between([92, 192, 'ok', -18], [92, 192, 'ok', 20], 2), look: see('x111', 'side') }),
    word('fr', 'No', 'Hold up two fingers together and swing them from side to side.', { hold: 0, right: between([92, 188, 'two', -20], [92, 188, 'two', 20], 2), look: see('1100', 'side') }),
    word('fr', 'Help', 'Put your flat palm under your other fist and lift both together.', { hold: 0, right: go([124, 232, 'flat', 84, 0, -62], [124, 188, 'flat', 84, 0, -62]), left: go([176, 208, 'fist', 60, 40], [176, 164, 'fist', 60, 40]), look: see('xxxx', 'up') }),
    word('fr', 'Good', 'Hold your closed fingertips at your lips, then bring the hand forward.', { near: 'From your lips', hold: 8, right: go([150, 116, 'pinch', 46, 150], [116, 158, 'pinch', 30, 150]), look: see('O', 'out') }),
    word('fr', 'Water', 'Hold your index finger under your mouth and bend it a few times.', { near: 'Under your mouth', right: between([146, 142, 'point', 14, 70], [146, 142, 'hook', 14, 70], 3), look: see('1000', 'change', '0000') }),
    word('fr', 'Eat', 'Bring your closed fingertips to your mouth, twice.', MOUTH),
    word('fr', 'Love', 'Lay a flat hand on your heart, then move it forward in a curve.', { near: 'From your heart', right: go([172, 194, 'flat', 52, 180], [120, 190, 'flat', 24, 180, 54]), look: see('1111', 'out') }),
  ],
  // br 475, 2830, 3904, 6941, 233, 207, 2136, 421, 595, 2423, 2312, 3144
  br: [
    word('br', 'Hi', 'Make an O with your hand, then move it out and raise your little finger for an I.', { right: go([112, 176, 'pinch', 10], [76, 168, 'pinky']), look: see('O', 'change', '0001') }),
    word('br', 'Thank you', 'Touch your forehead with flat fingers, then bring the hand forward.', { near: 'From your forehead', hold: 12, right: go([140, 66, 'flat', 40, 180], [104, 112, 'flat', 20, 180, 50]), look: see('1111', 'out') }),
    word('br', 'Please', 'Press your palms together and move them forward.', PRAY),
    word('br', 'Sorry', 'Stretch out your thumb and little finger and rest the hand on your chin.', { near: 'On your chin', right: still(158, 136, 'y', 4, 180), look: see('0001', 'still'), ms: 1800 }),
    word('br', 'Yes', 'Make a fist and nod it.', NOD),
    word('br', 'No', 'Point one finger up and move it from side to side.', WAG),
    word('br', 'Help', 'Set a fist on your flat palm and move both hands forward together.', { right: go([158, 186, 'fist', 60, 40], [158, 214, 'fist', 60, 40]), left: go([178, 210, 'flat', 84, 0, -62], [178, 238, 'flat', 84, 0, -62]), look: see('0000', 'out') }),
    word('br', 'Good', 'Hold your closed fingertips at your mouth, then open the hand as it moves out.', BLOOM('From your mouth', [112, 146, 'five', 14, 180])),
    word('br', 'Water', 'Make an L, put its thumb on your chin and wiggle the index finger.', { near: 'At your chin', hold: 4, right: between([152, 132, 'l', -14, 40], [152, 132, 'lean', -14, 40], 3), look: see('1000', 'change', '0000') }),
    word('br', 'Eat', 'Hold a flat hand at your mouth and bend its fingers towards you, twice.', { near: 'At your mouth', right: between([124, 128, 'flat', 40, 150], [124, 128, 'fold', 40, 150], 3), look: see('1111', 'change', '0000') }),
    word('br', 'Friend', 'Hold a flat hand palm up and tap the left side of your chest with its edge, twice.', { near: 'Left side of your chest', right: between([150, 200, 'flat', 84, 0, -50], [174, 192, 'flat', 84, 0, -50]), look: see('xxxx', 'tap') }),
    word('br', 'Love', 'Hold an open hand by your heart and close it into a fist there.', { near: 'At your heart', right: go([164, 194, 'five', 50, 180], [172, 196, 'fist', 50, 180]), look: see('1111', 'change', '0000') }),
  ],
  // ve 63, 68, 69
  ve: [
    word('ve', 'I love you', 'Stretch out your thumb, index and little finger, with the palm facing out.', { right: still(96, 180, 'fly'), look: see('1001', 'still'), ms: 1800 }),
    word('ve', 'Mum', 'Touch one side of your mouth with your index finger, then the other side.', { near: 'Beside your mouth', hold: 8, right: via([146, 118, 'point', 40, 70], [160, 126, 'point', 48, 70], [174, 118, 'point', 56, 70]), look: see('1000', 'out') }),
    word('ve', 'Dad', 'Lay your index finger above your lips, then under them.', { near: 'Above and below your mouth', hold: 8, right: via([172, 104, 'point', 84], [150, 118, 'point', 84], [172, 136, 'point', 84]), look: see('1000', 'down') }),
  ],
  // Saudi Arabia 28, 57, 59, 75, 396. Egypt 74, 39
  sa: [
    word('sa', 'Eat', 'Bring your closed fingertips to your mouth.', MOUTH),
    word('sa', 'Finished', 'Hold both flat hands together, palms out, and move them apart.', { ...both(go([144, 184, 'flat'], [86, 184, 'flat'])), look: see('1111', 'slide') }),
    word('sa', 'Come', 'Hold a flat hand out and draw it towards you.', { right: go([84, 158, 'flat', 14, 180, 40], [122, 200, 'flat', 36, 180]), look: see('1111', 'out') }),
    word('sa', 'Friend', 'Clasp your two hands together.', CLASP),
    word('sa', 'Home (Egypt)', 'Touch the palm of one flat hand with the fist of the other.', { right: between([130, 192, 'fist', 60, 40], [152, 192, 'fist', 60, 40]), left: still(180, 194, 'flat', 4, 90), look: see('0000', 'tap') }),
    word('sa', 'Mum (Egypt)', 'Touch your cheek beside your mouth with your index finger.', { near: 'Beside your mouth', hold: 8, right: between([122, 124, 'point', 36, 70], [142, 112, 'point', 42, 70]), look: see('1000', 'tap') }),
  ],
  // jp 188, 184, 74, 73, 115, 128, 11
  jp: [
    word('jp', 'Thank you', 'Lay one hand flat, palm down. Rest the edge of the other hand on its back and lift it up.', { hold: 0, right: go([140, 206, 'flat', 30, 80], [140, 162, 'flat', 30, 80]), left: still(174, 216, 'flat', 80, 0, 44), look: see('1111', 'up') }),
    word('jp', 'Please', 'Hold a flat hand upright in front of your face, with its edge forward, and bow a little.', { near: 'In front of your face', right: go([140, 128, 'flat', 4, 84], [140, 156, 'flat', 4, 84, 20]), look: see('1111', 'out') }),
    word('jp', 'Eat', 'Bring your closed fingertips to your mouth, twice.', MOUTH),
    word('jp', 'I', 'Point to yourself and touch your chest.', ME),
    word('jp', 'You', 'Point forward with your index finger.', YOU),
    word('jp', 'Understand', 'Pat your chest with a flat hand, twice.', { near: 'On your chest', right: between([134, 190, 'flat', 50, 180], [158, 200, 'flat', 50, 180]), look: see('1111', 'tap') }),
    word('jp', 'What?', 'Point one finger up and move it quickly from side to side.', WAG),
  ],
  // kr 67, 61, 107, 59
  kr: [
    word('kr', 'Good', 'Hold a fist at your nose, then move it forward.', { near: 'From your nose', right: go([150, 98, 'fist', 40, 70], [116, 128, 'fist', 20, 70]), look: see('0000', 'out') }),
    word('kr', 'What?', 'Point one finger up and move it from side to side.', WAG),
    word('kr', 'Come', 'Point your index finger up and draw the hand towards you.', { right: go([76, 156, 'point', 0, 180], [120, 196, 'point', 0, 180]), look: see('1000', 'out') }),
  ],
  // cn 24, 21, 22
  cn: [
    word('cn', 'Hello', 'Open your hand, palm out, and move it from side to side.', WAVE),
    word('cn', 'You', 'Point forward with your index finger.', YOU),
    word('cn', 'I', 'Lay a flat hand on your chest.', { near: 'On your chest', right: go([122, 186, 'flat', 72, 180], [156, 204, 'flat', 72, 180]), look: see('1111', 'out') }),
  ],
  // ru 4, 2, 64, 65, 74, 14
  ru: [
    word('ru', 'Home', 'Bring the fingertips of both flat hands together, like a roof.', { ms: 2600, hold: 12, right: [[0, 132, 170, 'flat', 44, 70], [.3, 156, 158, 'flat', 44, 70], [1, 156, 158, 'flat', 44, 70]], left: [[0, 188, 170, 'flat', 44, 70], [.3, 164, 158, 'flat', 44, 70], [1, 164, 158, 'flat', 44, 70]], look: see('1111', 'still') }),
    word('ru', 'Mum', 'Touch one side of your chin with a flat hand, then the other side.', { near: 'On your chin', hold: 12, right: via([140, 120, 'flat', 30, 90], [156, 132, 'flat', 38, 90], [174, 122, 'flat', 46, 90]), look: see('1111', 'out') }),
    word('ru', 'Dad', 'Touch your forehead with the edge of a flat hand, then your chin.', { near: 'From your forehead to your chin', hold: 12, right: via([160, 66, 'flat', 80], [138, 94, 'flat', 78], [160, 126, 'flat', 80]), look: see('xxxx', 'down') }),
    word('ru', 'Nice', 'Rub a flat hand in a circle on your chest.', RUB_FLAT),
    word('ru', 'What?', 'Point one finger up and move it from side to side.', WAG),
  ],
  // pl 924, 277, 1298, 892, 1065, 1572, 1549
  pl: [
    word('pl', 'Hi, bye', 'Open your hand and wave it from side to side.', WAVE),
    word('pl', 'Thank you', 'Touch your chin with both flat hands, then bring them forward.', TWO_LIPS),
    word('pl', 'Help', 'Tap the edge of one flat hand on your other palm, twice.', { hold: 0, right: between([140, 178, 'flat', 38, 72], [146, 206, 'flat', 38, 72]), left: PALM, look: see('1111', 'tap') }),
    word('pl', 'Good', 'Touch your index finger to your thumb, spread the others and move the hand forward.', OK_OUT),
    word('pl', 'Water', 'Hold two fingers together and tap them under your lips, twice.', { near: 'Under your lips', hold: 8, right: between([140, 142, 'two', 76], [154, 126, 'two', 76]), look: see('1100', 'tap') }),
    word('pl', 'Eat', 'Bring your closed fingertips to your mouth, twice.', MOUTH),
    word('pl', 'Love', 'Cross both flat hands on your chest.', HEART),
  ],
  // se 6, 7, 5
  se: [
    word('se', 'Know', 'Touch the side of your forehead with flat fingertips, twice.', { near: 'At your forehead', hold: 12, right: between([112, 76, 'flat', 36, 180], [134, 62, 'flat', 36, 180]), look: see('1111', 'tap') }),
    word('se', 'See', 'Point two spread fingers from your eyes, then move the hand forward.', { near: 'From your eyes', hold: 8, right: go([146, 84, 'pair', 14, 180], [112, 132, 'pair', 8, 180, 40]), look: see('11xx', 'out') }),
    word('se', 'Deaf', 'Touch your ear with your index finger, then your mouth.', EAR_CHIN('point')),
  ],
  // fi 3, 28, 42, 162
  fi: [
    word('fi', 'Hi', 'Open your hand, palm out, and move it up and out a little.', { right: go([106, 188, 'five'], [78, 152, 'five', -8]), look: see('1111', 'up') }),
    word('fi', 'Thank you', 'Hold a flat hand palm up in front of you and move it well forward.', { right: go([126, 176, 'flat', 40, 180, 30], [112, 226, 'flat', 30, 180, 60]), look: see('1111', 'out') }),
    word('fi', 'No', 'Hold both flat hands palm up and move them apart.', { ...both(go([138, 206, 'flat', 10, 180, 46], [78, 206, 'flat', 0, 180, 46])), look: see('1111', 'slide') }),
    word('fi', 'Eat', 'Bring your closed fingertips to your mouth, twice.', MOUTH),
  ],
  // it 187, 574, 579, 47
  it: [
    word('it', 'Thank you', 'Touch your chin with flat fingers, then bring the hand forward.', LIPS),
    word('it', 'No', 'Point one finger up and shake it from side to side.', WAG),
    word('it', 'Love', 'Cross both open hands on your chest, then move them forward.', { near: 'From your chest', right: go([178, 188, 'five', 40, 180], [170, 220, 'five', 30, 180, 44]), left: go([142, 188, 'five', 40, 180], [150, 220, 'five', 30, 180, 44]), look: see('1111', 'out') }),
    word('it', 'Mum', 'Tap your cheek with the side of your fist, twice.', { near: 'On your cheek', right: between([116, 116, 'fist', 30, 70], [138, 108, 'fist', 30, 70]), look: see('0000', 'tap') }),
  ],
  // tr 32, 33, 34
  tr: [
    word('tr', 'I', 'Point to yourself and touch your chest, twice.', ME),
    word('tr', 'You', 'Point forward with your index finger.', YOU),
    word('tr', 'He, she', 'Point your index finger out to the side.', { hold: 8, right: go([112, 172, 'point', -20], [62, 160, 'point', -64]), look: see('1000', 'slide') }),
  ],
  // ke 1, 5, 3, 10
  ke: [
    word('ke', 'I', 'Tap your chest with a curved hand, twice.', { near: 'On your chest', right: between([132, 188, 'c', 66, 180], [156, 200, 'c', 66, 180]), look: see('cccc', 'tap') }),
    word('ke', 'Go', 'Point your index finger up and move the hand out to your side.', { right: go([122, 180, 'point'], [58, 180, 'point']), look: see('1000', 'slide') }),
    word('ke', 'School', 'Clap one flat hand onto your other palm, twice.', { right: between([152, 176, 'flat', 58, 0, 36], [166, 208, 'flat', 66, 0, 44]), left: PALM, look: see('xxxx', 'tap') }),
    word('ke', 'See', 'Hold two spread fingers by your eyes, then move the hand forward.', { near: 'From your eyes', hold: 8, right: go([146, 84, 'pair', 14, 180], [104, 142, 'pair', 6, 180, 40]), look: see('11xx', 'out') }),
  ],
  // et 125, 143, 101
  et: [
    word('et', 'Hello', 'Hold your closed fingertips at your temple, then move the hand out in a curve.', { near: 'From your temple', hold: 8, right: [[0, 126, 78, 'pinch', 40, 150], [.25, 126, 78, 'pinch', 40, 150], [.5, 98, 58, 'pinch', 18, 150], [.8, 74, 88, 'pinch', 0, 150], [1, 74, 88, 'pinch', 0, 150]], look: see('O', 'slide') }),
    word('et', 'Thank you', 'Touch your chin with both flat hands, then bring them forward.', TWO_LIPS),
    word('et', 'Water', 'Hold three fingers up and touch your lips with them, twice.', W_LIPS),
  ],
  // ng 2, 3
  ng: [
    word('ng', 'Good', 'Touch your chin with a flat hand, then lower it onto your other palm.', { near: 'From your chin to your palm', hold: 12, right: go([154, 118, 'flat', 22, 180], [186, 212, 'flat', 58, 180, 40]), left: PALM, look: see('1111', 'down') }),
    word('ng', 'See', 'Hold two spread fingers by your eyes, then move the hand forward.', { near: 'From your eyes', hold: 8, right: go([146, 84, 'pair', 14, 180], [112, 132, 'pair', 8, 180, 40]), look: see('11xx', 'out') }),
  ],
  // my 5
  my: [word('my', 'Hello', 'Hold a flat hand at your temple, then move it up and out.', { near: 'From your temple', hold: 12, right: go([130, 66, 'flat', 42, 180], [70, 48, 'flat', 14, 180]), look: see('1111', 'out') })],
  // es 3601, 3352, 8008, 854, 290, 8344, 478, 442
  es: [
    word('es', 'Hello', 'Open your hand and wave it from side to side.', WAVE),
    word('es', 'Thank you', 'Touch your chin with both flat hands, then bring them forward.', TWO_LIPS),
    word('es', 'No', 'Point one finger up and swing it once from one side to the other.', { right: go([112, 176, 'point', 26], [70, 176, 'point', -26]), look: see('1000', 'slide') }),
    word('es', 'Help', 'Hold both flat hands palm up and move them forward together.', { ...both(go([116, 178, 'flat', 0, 180, 40], [116, 216, 'flat', 0, 180, 62])), look: see('1111', 'out') }),
    word('es', 'Water', 'Tap your chin with the side of a flat hand, twice.', { near: 'On your chin', right: between([128, 154, 'flat', 14, 84], [150, 142, 'flat', 14, 84]), look: see('1111', 'tap') }),
    word('es', 'Eat', 'Move your closed fingertips to your mouth and back, twice.', MOUTH),
    word('es', 'Friend', 'Clasp your two hands together and shake them a little.', CLASP),
    word('es', 'Love', 'Cross both flat hands on your chest.', HEART),
  ],
  // nl 1, 44, 72
  nl: [
    word('nl', 'Thank you', 'Touch your chin with flat fingers, then bring the hand forward.', LIPS),
    word('nl', 'Good', 'Make a fist and point your thumb up.', THUMB),
    word('nl', 'Know', 'Touch your temple with your index finger, then move the hand down.', { near: 'From your temple', hold: 8, right: go([128, 72, 'point', 40, 180], [104, 128, 'point', 20, 180]), look: see('1000', 'down') }),
  ],
  // pk 7, 12, 2
  pk: [
    word('pk', 'Friend', 'Bring your two index fingers together, side by side.', { right: between([134, 186, 'point', 30, 0], [152, 200, 'point', 30, 0], 2), left: still(170, 204, 'point', 30, 0), look: see('1000', 'tap') }),
    word('pk', 'My', 'Point to yourself and tap your chest with your finger, twice.', ME),
  ],
  // th 49, 46
  th: [
    word('th', 'Thank you', 'Hold your flat hands together in front of you, then open them out to the sides.', { ...both(go([150, 184, 'flat', 8, 96], [92, 176, 'flat', 0, 0])), look: see('1111', 'slide') }),
    word('th', 'Deaf', 'Touch your ear with two fingers held together, then touch near your mouth.', EAR_CHIN('two')),
  ],
  ir: [word('ir', 'Esharani', 'A name proposed for this sign language. Hold one open hand palm up and circle a fist with its thumb out above it.', { right: circle(156, 184, 15, 'thumb', 10, 0, 40), left: still(178, 230, 'five', 80, 0, -62), look: see('0000', 'circle') })],
  id: [word('id', 'Thank you', 'Touch your chin with a flat hand, then move it forward in a small curve.', LIPS)],
  // vn 2424, 2320, 616
  vn: [
    word('vn', 'Thank you', 'Hold your closed fingertips at your mouth, then slowly open the hand in front of you, palm up.', BLOOM('From your mouth', [116, 160, 'five', 14, 180, 40])),
    word('vn', 'Eat', 'Bring your closed fingertips to your mouth.', { ...MOUTH, like: 'mouth' }),
    word('vn', 'Friend', 'Take hold of one hand with the other and shake them gently, twice.', CLASP),
  ],
}
const PUDDLE = 'entries that signers wrote in the SignPuddle dictionary'
const SOURCES: Record<string, string> = {
  in: 'written descriptions from Bharathidasan University and Special Education Notes', vn: 'the written descriptions in the Vietnamese sign dictionary tudienngonngukyhieu.com, which lists other local forms too',
  ir: 'the description by the Deaf linguist Ardavan Guity', id: 'a description by the State University of Surabaya. Other signs were described in conflicting ways, so they are left out',
}
export const phrasesOf = (id: string): readonly Word[] => PHRASES[id] ?? []
export const phraseSource = (id: string) => PHRASES[id] ? SOURCES[id] ?? PUDDLE : ''
