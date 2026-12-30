import { phrasesOf, phraseSource } from './landPhrases'
import { formed, handAt, turned, type FormName, type Sign } from './signPhrases'
import { typicalHand, type Points } from './signs'

/**
 * The first hand shapes of sign languages around the world, drawn for Eaves from published charts and descriptions.
 * Only what could be read clearly from a source is here. A country without one says so instead of guessing.
 */
/** A hand shape by its name, or a capital letter for the hand of that ASL letter. */
export type Shape = FormName | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'K' | 'L' | 'M' | 'N' | 'O' | 'P' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y'
/** Roll and yaw in degrees. Yaw 180 shows the back of the hand. */
export type Pose = readonly [roll: number, yaw: number]
export interface Item { label: string; how: string; shape?: Shape; pose?: Pose; /** Drawn in the air, like in ASL. */ air?: 'J' | 'Z'; /** Two hands that move. */ sign?: Sign; /** Where two hands must meet. */ touch?: { on: 'tip'; tip: number } | { on: 'palm'; with: 'point' | 'two' | 'trio' | 'pair' }; /** A word spelled with still shapes of this alphabet. */ spell?: readonly Item[]; /** Items that look nearly the same share this. */ like?: string }
export interface Set { name: string; items: readonly Item[] }
/** `id` is the country code, which is also the name of its flag. */
export interface Land { id: string; country: string; name: string; sets: readonly Set[]; note: string; source: string; /** Where the phrases come from. */ phrases?: string }

export const shapeOfHand = (shape: Shape): Points => /^[A-Z]$/.test(shape) ? typicalHand(shape)! : formed(shape as FormName)
export const posed = (p: Points, pose?: Pose): Points => pose ? turned(p, pose[0], pose[1], 0, false) : p

const DOWN: Pose = [180, 180], SIDE: Pose = [90, 180], BACK: Pose = [0, 180]
const HOW: Partial<Record<Shape, string>> = {
  A: 'Make a fist with your thumb at its side.', B: 'Hold four fingers straight up and fold your thumb across the palm.', C: 'Curve your hand like the letter C.', D: 'Point your index finger up. Let the others meet your thumb.',
  E: 'Bend all your fingertips down towards the thumb.', F: 'Touch your index finger to your thumb and raise the other three.', G: 'Point your index finger sideways with your thumb beside it.', H: 'Point your index and middle fingers sideways, together.',
  I: 'Raise only your little finger.', K: 'Raise your index and middle fingers and put your thumb between them.', L: 'Raise your index finger and stretch your thumb out.', M: 'Fold three fingers over your thumb.', N: 'Fold two fingers over your thumb.',
  O: 'Bring your fingertips and thumb together in a round shape.', P: 'Make a K and point it down.', Q: 'Point your index finger and thumb down.', R: 'Cross your index and middle fingers.', S: 'Make a fist with your thumb across the front.',
  U: 'Raise your index and middle fingers together.', V: 'Raise your index and middle fingers apart.', W: 'Raise your index, middle and ring fingers apart.', X: 'Raise your index finger and bend it like a hook.', Y: 'Stretch out your thumb and little finger.',
  point: 'Raise your index finger.', pair: 'Raise your index and middle fingers apart.', two: 'Raise your index and middle fingers together.', w: 'Raise your index, middle and ring fingers apart.', trio: 'Raise your index, middle and ring fingers together.',
  four: 'Raise four fingers and fold your thumb across the palm.', five: 'Open all five fingers wide.', flat: 'Hold your hand flat with the fingers together.', pinky: 'Raise only your little finger.', hook: 'Raise your index finger and bend it like a hook.',
  three: 'Raise your thumb, index and middle fingers.', thumb: 'Make a fist and stretch your thumb out.', fist: 'Close your hand in a fist.', a: 'Make a fist with your thumb at its side.', y: 'Stretch out your thumb and little finger.', l: 'Raise your index finger and stretch your thumb out.',
  horns: 'Raise your index and little fingers. Fold the others.', pinch: 'Bring all your fingertips and thumb together, flat.', r: 'Cross your index and middle fingers.', hooks: 'Raise your index and middle fingers, apart, and bend both like hooks.', last: 'Raise your ring and little fingers together.',
  claw: 'Spread your fingers and curve them all.',
}
/** The letters of a chart that use the same hand as the ASL letter. */
const same = (letters: string): Item[] => [...letters].map(l => l === 'J' ? { label: l, air: 'J', how: 'Raise your little finger and draw a J in the air.' } : l === 'Z' ? { label: l, air: 'Z', how: 'Draw a Z in the air with your index finger.' } : { label: l, shape: l as Shape, how: HOW[l as Shape]! })
const item = (label: string, shape: Shape, how = HOW[shape]!, pose?: Pose): Item => ({ label, shape, how, pose })
const down = (label: string, shape: Shape, how: string) => item(label, shape, how, DOWN)
const side = (label: string, shape: Shape, how: string) => item(label, shape, how, SIDE)
const inOrder = (items: Item[], locale: string) => [...items].sort((a, b) => a.label.localeCompare(b.label, locale))

/** The left hand stays open while the right index finger taps one of its fingertips: the vowels of the British family. */
const OPEN_HAND = [[0, 206, 204, 'five', -14]] as const
const vowel = (label: string, tip: number, finger: string): Item => {
  const [x, y] = handAt(OPEN_HAND, 0, true)[tip]! as unknown as [number, number]
  const how = `Hold one hand open. Touch the tip of its ${finger} with the index finger of your other hand.`
  const away = [x - 30, y - 4, 'point', 62] as const, at = [x - 3, y, 'point', 62] as const
  return { label, how, touch: { on: 'tip', tip }, sign: { id: 'touch-' + tip, scene: 'greet', en: label, how, hold: 8, ms: 2200, left: OPEN_HAND, right: [[0, ...away], [.3, ...at], [.5, ...away], [.75, ...at], [1, ...at]], look: { from: 'xxxx', move: 'tap' } } }
}
const VOWELS: Item[] = [vowel('A', 4, 'thumb'), vowel('E', 8, 'index finger'), vowel('I', 12, 'middle finger'), vowel('O', 16, 'ring finger'), vowel('U', 20, 'little finger')]
/** Fingers of one hand laid on the open palm of the other. */
const PALM_UP = [[0, 196, 212, 'flat', 40]] as const
const onPalm = (label: string, shape: 'point' | 'two' | 'trio' | 'pair', fingers: string): Item => {
  const how = `Hold one palm open. Lay ${fingers} of your other hand across it.`
  const away = [150, 186, shape, 76] as const, at = [194, 214, shape, 76] as const
  return { label, how, touch: { on: 'palm', with: shape }, sign: { id: 'palm-' + shape, scene: 'greet', en: label, how, hold: 8, ms: 2000, left: PALM_UP, right: [[0, ...away], [.2, ...away], [.6, ...at], [1, ...at]], look: { from: 'xxxx', move: 'tap' } } }
}
const BRITISH: Set[] = [{ name: 'Vowels', items: VOWELS }, { name: 'Letters on the palm', items: [onPalm('L', 'point', 'the index finger'), onPalm('M', 'trio', 'three fingers'), onPalm('N', 'two', 'two fingers'), onPalm('V', 'pair', 'two spread fingers'), item('C', 'C', 'Curve one hand like the letter C.')] }]

const ASL_LETTERS = 'ABCDEFGHIJKLMNOPQRSUVWXYZ'
const upTo = (n: number) => [item('1', 'point'), item('2', 'pair'), item('3', 'w'), item('4', 'four'), item('5', 'five')].slice(0, n)
const COMMONS = 'Chart on Wikimedia Commons'
const cyrillic = (more: Item[]) => inOrder([item('А', 'a'), item('В', 'flat'), down('Г', 'l', 'Point your index finger down and stretch your thumb out.'), down('Л', 'pair', 'Point two spread fingers down.'), down('М', 'w', 'Point three spread fingers down.'),
  item('О', 'F'), down('П', 'two', 'Point two fingers down, together.'), item('С', 'C'), down('Т', 'trio', 'Point three fingers down, together.'), item('У', 'Y'), item('Х', 'hook'), item('Ш', 'trio'), ...more], 'uk')
const ISL_NUMBERS = [...upTo(5), item('6', 'pinky'), item('7', 'hook', 'Raise your index finger and bend its tip.'), item('8', 'three'), item('9', 'nine', 'Turn a closed hand sideways and point your thumb down.'), item('0', 'O')]
const CHINESE = [item('1', 'point'), item('2', 'pair'), item('3', 'F', 'Close your thumb and index finger and raise the other three.'), item('4', 'four'), item('5', 'five'), item('6', 'y')]

const LETTERS_FIRST: readonly Land[] = [
  { id: 'in', country: 'India', name: 'Indian Sign Language', sets: [{ name: 'Numbers', items: ISL_NUMBERS }, { name: 'Vowels', items: VOWELS }], source: 'ISLRTC number chart, Government of India. Vowels follow the two-handed alphabet India shares with Britain.', note: 'Face your palm out for the numbers. Most letters use both hands.' },
  { id: 'ph', country: 'Philippines', name: 'Filipino Sign Language', sets: [{ name: 'Letters', items: same(ASL_LETTERS) }, { name: 'Numbers', items: [item('1', 'point'), item('2', 'pair'), item('3', 'three'), item('4', 'four'), item('5', 'five'), item('6', 'w', 'Raise three fingers. Touch your little finger with your thumb.'), item('7', 'seven', 'Raise all fingers but the ring finger. Touch it with your thumb.'), item('8', 'eight', 'Raise all fingers but the middle finger. Touch it with your thumb.'), item('9', 'F'), item('0', 'O')] }], source: COMMONS + ': FSL alphabet and numbers', note: 'The letter T has its own local shape, so it is left out here.' },
  { id: 'gb', country: 'United Kingdom', name: 'British Sign Language', sets: BRITISH, source: COMMONS + ': British Sign Language chart', note: 'British letters use two hands. Vowels are the five fingertips.' },
  { id: 'au', country: 'Australia', name: 'Auslan', sets: BRITISH, source: COMMONS + ': two-handed alphabet, shared with Britain', note: 'Auslan uses the same two-handed alphabet as Britain.' },
  { id: 'nz', country: 'New Zealand', name: 'New Zealand Sign Language', sets: BRITISH, source: COMMONS + ': two-handed alphabet, shared with Britain', note: 'New Zealand uses the same two-handed alphabet as Britain.' },
  { id: 'ie', country: 'Ireland', name: 'Irish Sign Language', sets: [{ name: 'Letters', items: inOrder([...same('ABCDEIORSUVWY'), item('H', 'horns'), down('M', 'trio', 'Point three fingers down, together.'), down('N', 'two', 'Point two fingers down, together.')], 'en') }], source: COMMONS + ': Irish Sign Language alphabet', note: 'Irish letters use one hand, unlike the British ones.' },
  { id: 'de', country: 'Germany', name: 'German Sign Language', sets: [{ name: 'Letters', items: inOrder([...same('ABCDEFGHIJKLOPQRSUVWXYZ'), down('M', 'trio', 'Point three fingers down, together.'), down('N', 'two', 'Point two fingers down, together.'), side('T', 'l', 'Point your index finger sideways and your thumb up.'), item('Sch', 'five')], 'de') }], source: COMMONS + ': Das Fingeralphabet', note: 'For Ä, Ö and Ü, make A, O or U and move your hand down a little.' },
  { id: 'fr', country: 'France', name: 'French Sign Language', sets: [{ name: 'Letters', items: inOrder([...same('BCDEFIKLORSUVWYZ'), item('A', 'thumb'), item('G', 'point', 'Raise your index finger, with your thumb close beside it.'), item('H', 'horns'), side('M', 'trio', 'Point three fingers sideways, together.'), side('N', 'two', 'Point two fingers sideways, together.'), down('Q', 'point', 'Point your index finger down.'), item('X', 'hooks')], 'fr') }], source: COMMONS + ': Alphabet LSF', note: 'J, P and T are left out, because they move or need a closer look.' },
  { id: 'br', country: 'Brazil', name: 'Brazilian Sign Language (Libras)', sets: [{ name: 'Letters', items: inOrder([...same('ABCDEIJLORSUVWZ'), item('G', 'point', 'Raise your index finger, with your thumb close beside it.'), down('M', 'trio', 'Point three fingers down, together.'), down('N', 'two', 'Point two fingers down, together.'), down('Q', 'point', 'Point your index finger down.')], 'pt') }], source: 'Libras alphabet chart by Toda Matéria', note: 'F and T need a crossed shape, and H, K, X and Y also move, so they are left out.' },
  { id: 've', country: 'Venezuela', name: 'Venezuelan Sign Language', sets: [{ name: 'Letters', items: same('ABCDEGHIKLORUVWY') }], source: COMMONS + ': Venezuelan Sign Language alphabet', note: 'Spanish-speaking countries each have their own sign language.' },
  { id: 'il', country: 'Israel', name: 'Israeli Sign Language', sets: [{ name: 'Letters', items: [item('א', 'thumb'), item('ב', 'B'), item('ג', 'G'), item('ד', 'D'), item('ה', 'H'), item('ו', 'point'), { label: 'ז', air: 'Z', how: 'Draw a Z in the air with your index finger.' }, item('ח', 'horns'), item('ט', 'F'), item('י', 'I'), item('כ', 'C'), item('ל', 'L'), item('מ', 'M'), item('נ', 'N'), item('ס', 'S'), item('ע', 'hooks'), item('פ', 'P'), item('צ', 'three'), item('ק', 'K'), item('ר', 'R'), item('ש', 'W'), item('ת', 'T', 'Put your thumb between your index and middle fingers.')] }], source: 'Wikipedia: Israeli Sign Language, manual alphabet', note: 'For a final letter such as ם, move the hand down.' },
  { id: 'sa', country: 'Arab countries', name: 'Arabic finger alphabet', sets: [{ name: 'Letters', items: [item('أ', 'thumb'), item('ب', 'point'), item('ت', 'two'), item('ث', 'trio'), item('س', 'flat'), item('ش', 'five'), item('ع', 'H'), item('ك', 'B'), item('ل', 'L'), item('ي', 'Y'), item('لا', 'horns')] }], source: COMMONS + ': Arabic alphabet in sign language', note: 'Saudi Arabia, Egypt and other countries have their own sign languages. This alphabet is used in several of them.' },
  { id: 'jp', country: 'Japan', name: 'Japanese Sign Language', sets: [{ name: 'Kana', items: [item('あ', 'thumb'), item('い', 'I'), item('う', 'U'), item('え', 'E'), item('お', 'O'), item('か', 'K'), item('け', 'B'), item('さ', 'S'), item('た', 'thumb', 'Make a fist and point your thumb up.', [90, 180]), item('て', 'flat'), down('な', 'two', 'Point two fingers down.'), side('に', 'pair', 'Point two spread fingers sideways.'), item('ぬ', 'hook'), down('ね', 'five', 'Point all five fingers down, spread.'), side('は', 'two', 'Point two fingers sideways, together.'), item('ひ', 'point'), down('ふ', 'l', 'Point your index finger down and stretch your thumb out.'), down('へ', 'y', 'Point your thumb and little finger down.'), down('ま', 'trio', 'Point three fingers down.'), side('み', 'w', 'Point three fingers sideways.'), side('む', 'l', 'Point your index finger sideways and your thumb up.'), item('め', 'F'), item('や', 'Y'), side('よ', 'four', 'Point four fingers sideways.'), item('ら', 'R'), item('わ', 'W')] }, { name: 'Numbers', items: upTo(4) }], source: COMMONS + ' and Wikipedia: yubimoji', note: 'These are 26 of the 46 kana. The rest move or were not clear enough to draw.' },
  { id: 'kr', country: 'South Korea', name: 'Korean Sign Language', sets: [{ name: 'Consonants', items: [down('ㄱ', 'l', 'Point your index finger down and stretch your thumb out.'), side('ㄴ', 'l', 'Point your index finger sideways and your thumb up.'), side('ㄷ', 'pair', 'Point two spread fingers sideways.'), side('ㄹ', 'w', 'Point three spread fingers sideways.'), item('ㅂ', 'four'), down('ㅅ', 'pair', 'Point two spread fingers down.'), item('ㅇ', 'F'), down('ㅈ', 'three', 'Point your index and middle fingers down and stretch your thumb out.'), item('ㅍ', 'E'), item('ㅎ', 'thumb', 'Make a fist and point your thumb up.', [90, 180])] }, { name: 'Vowels', items: [item('ㅏ', 'point'), item('ㅑ', 'two'), side('ㅓ', 'point', 'Point your index finger sideways.'), side('ㅕ', 'two', 'Point two fingers sideways, together.'), item('ㅗ', 'point', 'Raise your index finger, with the back of your hand facing out.', BACK), item('ㅛ', 'two', 'Raise two fingers, with the back of your hand facing out.', BACK), down('ㅜ', 'point', 'Point your index finger down.'), down('ㅠ', 'two', 'Point two fingers down, together.'), side('ㅡ', 'pinky', 'Point your little finger sideways.'), item('ㅣ', 'pinky'), item('ㅐ', 'horns')] }], source: COMMONS + ': Korean manual alphabet', note: 'The hand often copies the written letter.' },
  { id: 'cn', country: 'China', name: 'Chinese Sign Language', sets: [{ name: 'Numbers', items: [...CHINESE, item('7', 'pinch', 'Bring your fingertips together and point them up.'), item('8', 'l'), item('9', 'hook'), item('10', 'fist')] }], source: 'Wikipedia: Chinese number gestures, which are part of Chinese Sign Language', note: 'This is the northern way. The south signs 7 and 8 differently.' },
  { id: 'hk', country: 'Hong Kong', name: 'Hong Kong Sign Language', sets: [{ name: 'Numbers', items: [...CHINESE, item('7', 'l', 'Stretch your thumb out and point your index finger down.', DOWN), item('8', 'three'), item('9', 'hook')] }], source: 'Wikipedia: Chinese number gestures', note: 'These are everyday number gestures of the southern coast. Signers may use other forms too.' },
  { id: 'ru', country: 'Russia', name: 'Russian Sign Language', sets: [{ name: 'Letters', items: cyrillic([item('И', 'last'), item('Ы', 'horns')]) }], source: COMMONS + ': Russian and Ukrainian manual alphabets', note: 'These letters are the same in an old Russian chart and a modern Ukrainian one.' },
  { id: 'ua', country: 'Ukraine', name: 'Ukrainian Sign Language', sets: [{ name: 'Letters', items: cyrillic([item('І', 'pinky'), item('Ь', 'l')]) }], source: COMMONS + ': Ukrainian fingerspelling', note: 'Ї, Й, Ц and Щ are letters that also move, so they are left out.' },
  { id: 'pl', country: 'Poland', name: 'Polish Sign Language', sets: [{ name: 'Letters', items: [item('A', 'a'), item('B', 'flat'), item('E', 'pinch', 'Bring your flat fingers down onto your thumb.', [70, 0]), item('I', 'pinky'), ...same('J')] }], source: COMMONS + ': Polish manual alphabet, modern drawings', note: 'Only these letters have a clear modern drawing so far.' },
  { id: 'se', country: 'Sweden', name: 'Swedish Sign Language', sets: [{ name: 'Letters', items: [item('B', 'thumb', 'Make a fist and point your thumb up.', [90, 180]), item('D', 'flat'), item('K', 'K'), item('O', 'O'), item('S', 'C'), item('U', 'two'), item('V', 'pair'), item('W', 'w'), item('Y', 'five')] }], source: COMMONS + ': Swedish Sign Language alphabet', note: 'Sweden has its own alphabet. The letter S looks like an American C.' },
  { id: 'fi', country: 'Finland', name: 'Finnish Sign Language', sets: [{ name: 'Letters', items: same('ABCDEFGHIJKLOPQRSUVWXYZ') }], source: 'Finnish Wikipedia: Sormiaakkoset', note: 'Finland has used the international alphabet since the 1970s. It is almost the same as the American one.' },
  { id: 'it', country: 'Italy', name: 'Italian Sign Language', sets: [{ name: 'Letters', items: inOrder([...same('ABCDEILORUVWY'), item('S', 'thumb')], 'it') }], source: 'Italian Wikipedia: Alfabeto manuale', note: 'Italy uses a version of the international alphabet, with its own S.' },
  { id: 'tr', country: 'Türkiye', name: 'Turkish Sign Language', sets: [{ name: 'Letters', items: [item('C', 'C'), item('I', 'point'), item('L', 'L'), item('O', 'O')] }], source: COMMONS + ': Turkish Sign Language alphabet', note: 'Most Turkish letters use two hands. These four use one.' },
  { id: 'ke', country: 'Kenya', name: 'Kenyan Sign Language', sets: [{ name: 'Letters', items: same(ASL_LETTERS) }], source: 'Wikipedia: Kenyan Sign Language', note: 'The Kenyan alphabet comes mainly from the American one. Local shapes can differ.' },
  { id: 'et', country: 'Ethiopia', name: 'Ethiopian Sign Language', sets: [{ name: 'Letters taught at school', items: same(ASL_LETTERS) }], source: 'Wikipedia: Ethiopian sign languages', note: 'Ethiopia also has its own alphabet for the Ge’ez script, which is not drawn here yet. Deaf schools teach these American letters as well.' },
  { id: 'ng', country: 'Nigeria', name: 'Nigerian Sign Language', sets: [{ name: 'Letters', items: same(ASL_LETTERS) }], source: 'Wikipedia: Nigerian Sign Language', note: 'It grew from American Sign Language, so these are the American letters. Local shapes were not checked.' },
  { id: 'my', country: 'Malaysia', name: 'Malaysian Sign Language', sets: [{ name: 'Letters', items: same(ASL_LETTERS) }], source: 'Wikipedia: Malaysian Sign Language', note: 'It is based on American Sign Language, so these are the American letters. Local shapes were not checked.' },
  ...([['es', 'Spain', 'Spanish Sign Language'], ['nl', 'Netherlands', 'Sign Language of the Netherlands'], ['gr', 'Greece', 'Greek Sign Language'], ['pk', 'Pakistan', 'Pakistan Sign Language'], ['ir', 'Iran', 'Persian Sign Language'], ['id', 'Indonesia', 'Indonesian Sign Language'], ['th', 'Thailand', 'Thai Sign Language'], ['vn', 'Vietnam', 'Vietnamese Sign Language']] as const).map(([id, country, name]): Land => ({
    id, country, name, source: '', note: `Eaves has no checked drawing of the ${name} alphabet yet. This finger warm-up trains your hand for any sign language and is not part of it.`,
    sets: [{ name: 'Finger warm-up', items: [item('Point', 'point'), item('Two', 'pair'), item('Three', 'w'), item('Four', 'four'), item('Open', 'five'), item('Hook', 'hook'), item('Fist', 'fist'), item('Little finger', 'pinky')] }],
  })),
]
/** Two countries have no published phrase that could be read, but their own alphabet spells everyday words. */
const SPELLED: Record<string, readonly (readonly [label: string, word: string])[]> = { il: [['Hello · שלום', 'שלומ'], ['Thank you · תודה', 'תודה']], ua: [['Mum · МАМА', 'МАМА'], ['Dad · ТАТО', 'ТАТО']] }
const spelledIn = ({ id, sets }: Land): Item[] => (SPELLED[id] ?? []).map(([label, word]) => {
  const spell = [...word].map(l => sets[0]!.items.find(i => i.label === l)!)
  return { label, spell, how: `Spell it with one hand, letter by letter: ${spell.map(s => s.label).join(' ')}.` }
})
/** Phrases come last, because what a person has done is saved by the place of its set. */
export const LANDS: readonly Land[] = LETTERS_FIRST.map(land => {
  const items: Item[] = [...phrasesOf(land.id), ...spelledIn(land)]
  return items.length ? { ...land, sets: [...land.sets, { name: 'Phrases', items }], phrases: phraseSource(land.id) || `${land.source}. The words are spelled with these letters, because no published description of a sign was clear enough yet` } : land
})
export const landOf = (id: string) => LANDS.find(l => l.id === (id === 'eg' ? 'sa' : id))
/** True when the shapes shown belong to the country's own sign language. */
export const drawn = (land: Land) => !!land.source
