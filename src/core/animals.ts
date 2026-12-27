/** The animals a person can be, by the region they live in. Each is known for its voice. */
export type Body = 'bird' | 'owl' | 'parrot' | 'beast' | 'elephant' | 'primate' | 'bat' | 'whale' | 'dolphin' | 'seal' | 'penguin' | 'otter' | 'rodent' | 'panda' | 'koala'
export type Call = 'mimic' | 'song' | 'koel' | 'squawk' | 'trumpet' | 'rumble' | 'click' | 'whistle' | 'whoop' | 'bark' | 'giggle' | 'roar' | 'croak' | 'yip' | 'howl' | 'hoot' | 'whale' | 'laugh' | 'trill' | 'bray' | 'chatter' | 'wail' | 'bleat' | 'bellow'
export interface Animal { id: string; name: string; region: Region; fact: string; body: Body; call: Call; /** Higher or lower than usual. */ pitch: number; size?: number; tail?: number; crest?: number; ear?: number; nose?: number; mane?: number }
export type Region = 'Asia' | 'Africa' | 'Europe' | 'North America' | 'South America' | 'Oceania' | 'Antarctica'
export const REGIONS: Region[] = ['Asia', 'Africa', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica']

const row = (region: Region, id: string, name: string, fact: string, body: Body, call: Call, pitch: number, look: Partial<Animal> = {}): Animal => ({ id, name, region, fact, body, call, pitch, ...look })
export const ANIMALS: Animal[] = [
  row('Asia', 'myna', 'Myna', 'Mimics human speech and sounds.', 'bird', 'mimic', 1.1),
  row('Asia', 'koel', 'Koel', 'Its rising call is known across India.', 'bird', 'koel', 1, { tail: 1.5 }),
  row('Asia', 'parakeet', 'Parakeet', 'Learns and copies sounds.', 'parrot', 'squawk', 1.3, { tail: 1.6, size: .9 }),
  row('Asia', 'elephant-asia', 'Asian Elephant', 'Speaks in very low rumbles.', 'elephant', 'trumpet', 1, { ear: .7 }),
  row('Asia', 'tiger', 'Bengal Tiger', 'In India’s forests, a low chuff can mean hello.', 'beast', 'roar', .84, { ear: .68, tail: 1.3, nose: .83 }),
  row('Asia', 'otter', 'Asian Small-Clawed Otter', 'Has a dozen calls for its family.', 'otter', 'yip', 1.5),
  row('Asia', 'panda', 'Giant Panda', 'Bleats like a lamb to say hello.', 'panda', 'bleat', 1),
  row('Africa', 'grey-parrot', 'African Grey Parrot', 'One of the best mimics alive.', 'parrot', 'mimic', 1, { tail: .6 }),
  row('Africa', 'elephant-africa', 'African Elephant', 'Rumbles that travel for kilometres.', 'elephant', 'rumble', 1, { ear: 1.25 }),
  row('Africa', 'meerkat', 'Meerkat', 'A different alarm for each threat.', 'rodent', 'bark', 1.6, { size: .95, tail: 1.2 }),
  row('Africa', 'hyena', 'Spotted Hyena', 'Famous for its giggle.', 'beast', 'giggle', 1, { ear: .8, tail: .6, mane: .5 }),
  row('Africa', 'vervet', 'Vervet Monkey', 'Has a word for leopard, eagle and snake.', 'primate', 'chatter', 1.1, { tail: 1.4 }),
  row('Africa', 'galago', 'Bush Baby', 'Cries like a baby at night.', 'primate', 'wail', 1.4, { ear: 1.7, size: .85, tail: 1.5 }),
  row('Africa', 'lion', 'African Lion', 'A roar heard eight kilometres away.', 'beast', 'roar', 1, { mane: 1.5, ear: .5, tail: 1.2 }),
  row('Europe', 'raven', 'Raven', 'Clever talker and copycat.', 'bird', 'croak', 1, { size: 1.1, nose: 1.3 }),
  row('Europe', 'nightingale', 'Nightingale', 'Knows hundreds of songs.', 'bird', 'song', 1.3, { size: .9, nose: .7 }),
  row('Europe', 'fox', 'Red Fox', 'Barks, screams and calls.', 'beast', 'bark', 1.2, { ear: 1.5, nose: 1.15, tail: 1.8 }),
  row('Europe', 'wolf', 'Gray Wolf', 'Howls to find its family.', 'beast', 'howl', 1, { ear: 1.1, nose: 1.2, tail: 1.3 }),
  row('Europe', 'starling', 'European Starling', 'Copies birds, phones and doors.', 'bird', 'mimic', 1.3, { tail: .6 }),
  row('Europe', 'pipistrelle', 'Pipistrelle Bat', 'Sees with echoes.', 'bat', 'click', 1.4, { size: .9, ear: .8 }),
  row('Europe', 'dolphin-europe', 'Bottlenose Dolphin', 'Each one has its own whistle name.', 'dolphin', 'whistle', 1),
  row('North America', 'mockingbird', 'Northern Mockingbird', 'Sings the songs of others.', 'bird', 'mimic', 1.2, { tail: 1.5 }),
  row('North America', 'owl', 'Great Horned Owl', 'Finds a mouse by sound alone.', 'owl', 'hoot', 1),
  row('North America', 'prairie-dog', 'Prairie Dog', 'Describes intruders in its calls.', 'rodent', 'yip', 1.3, { tail: .5 }),
  row('North America', 'coyote', 'Coyote', 'Howls, yips and barks.', 'beast', 'howl', 1.35, { ear: 1.35, nose: 1.2, tail: 1.4, size: .93 }),
  row('North America', 'humpback', 'Humpback Whale', 'Sings for hours, and the song travels.', 'whale', 'whale', 1),
  row('North America', 'common-raven', 'Common Raven', 'Learns new calls all its life.', 'bird', 'croak', 1.15, { nose: 1.4 }),
  row('North America', 'brown-bat', 'Little Brown Bat', 'Draws the night with echoes.', 'bat', 'click', 1.1),
  row('South America', 'macaw', 'Macaw', 'Loud, bright and good at copying.', 'parrot', 'squawk', .9, { tail: 1.9 }),
  row('South America', 'howler', 'Black Howler Monkey', 'The loudest animal in the Americas.', 'primate', 'roar', 1.3, { tail: 1.5, size: 1.08 }),
  row('South America', 'boto', 'Amazon River Dolphin', 'Clicks its way through dark water.', 'dolphin', 'click', .8, { nose: 1.7 }),
  row('South America', 'capuchin', 'Capuchin Monkey', 'Many calls for many moods.', 'primate', 'chatter', 1.3, { size: .92, tail: 1.3 }),
  row('South America', 'cock-of-the-rock', 'Andean Cock-of-the-Rock', 'Sings and dances for an audience.', 'bird', 'croak', 1.5, { crest: 1.7, nose: .7, tail: .7 }),
  row('South America', 'vampire-bat', 'Vampire Bat', 'Calls to friends it shares food with.', 'bat', 'chatter', 1.5, { ear: 1.35, size: .92 }),
  row('South America', 'amazon-parrot', 'Amazon Parrot', 'Learns the accent of its home.', 'parrot', 'mimic', .9, { tail: .7 }),
  row('Oceania', 'lyrebird', 'Superb Lyrebird', 'Copies cameras and chainsaws.', 'bird', 'mimic', 1, { tail: 2.4, crest: .5 }),
  row('Oceania', 'kookaburra', 'Kookaburra', 'Laughs at sunrise.', 'bird', 'laugh', 1, { nose: 1.7, size: 1.05 }),
  row('Oceania', 'cockatoo', 'Sulphur-Crested Cockatoo', 'Talks, screeches and dances.', 'parrot', 'squawk', 1, { crest: 1.8, tail: .8 }),
  row('Oceania', 'dingo', 'Dingo', 'Howls more than it barks.', 'beast', 'howl', 1.15, { ear: 1.2, tail: 1.2 }),
  row('Oceania', 'koala', 'Koala', 'A tiny body with a bellow as deep as a bison.', 'koala', 'bellow', 1),
  row('Oceania', 'flying-fox', 'Grey-Headed Flying Fox', 'Noisy in a crowd of thousands.', 'bat', 'chatter', .85, { size: 1.08, nose: 1.3 }),
  row('Oceania', 'dolphin-oceania', 'Bottlenose Dolphin', 'Whistles and clicks to its pod.', 'dolphin', 'whistle', 1.15),
  row('Oceania', 'magpie', 'Australian Magpie', 'Sings duets.', 'bird', 'song', .9, { size: 1.05 }),
  row('Antarctica', 'emperor-penguin', 'Emperor Penguin', 'Finds its partner by voice in a crowd.', 'penguin', 'bray', 1, { size: 1.08 }),
  row('Antarctica', 'adelie', 'Adélie Penguin', 'Small and very talkative.', 'penguin', 'bray', 1.35, { size: .9, tail: 1.5 }),
  row('Antarctica', 'weddell-seal', 'Weddell Seal', 'Sounds like a spaceship under the ice.', 'seal', 'trill', 1),
  row('Antarctica', 'leopard-seal', 'Leopard Seal', 'Trills through the summer.', 'seal', 'trill', .7, { nose: 1.5 }),
  row('Antarctica', 'crabeater-seal', 'Crabeater Seal', 'Calls most when it is courting.', 'seal', 'rumble', 1.4, { size: .93 }),
  row('Antarctica', 'orca', 'Orca', 'Every family has its own dialect.', 'dolphin', 'whistle', .7, { nose: .3, tail: 1.2, size: 1.1, crest: 1.8 }),
  row('Antarctica', 'minke', 'Antarctic Minke Whale', 'Quacks like a duck under water.', 'whale', 'croak', .6, { size: .92 }),
]
/** Shown until a person chooses. */
export const FIRST_ANIMAL = 'myna'
export const animalOf = (id?: string) => ANIMALS.find(a => a.id === id)
export const isAnimal = (id: string) => ANIMALS.some(a => a.id === id)

/** The region a country name or code belongs to, for a first suggestion. */
const WHERE: [Region, RegExp][] = [
  ['Africa', /nigeria|kenya|ghana|egypt|ethiopia|south africa|tanzania|uganda|morocco|algeria|congo|senegal|somalia|sudan|zambia|zimbabwe|rwanda|cameroon|africa/i],
  ['South America', /brazil|argentina|colombia|peru|chile|venezuela|ecuador|bolivia|uruguay|paraguay|south america/i],
  ['North America', /united states|canada|mexico|cuba|guatemala|jamaica|costa rica|panama|dominican|haiti|north america/i],
  ['Oceania', /australia|new zealand|fiji|samoa|tonga|papua|oceania/i], ['Antarctica', /antarctica/i],
  ['Europe', /france|germany|spain|italy|united kingdom|england|ireland|portugal|netherlands|belgium|poland|ukraine|russia|sweden|norway|denmark|finland|greece|austria|switzerland|romania|hungary|czech|serbia|europe/i],
]
export const regionOf = (place: string, zone = ''): Region => WHERE.find(([, r]) => r.test(place))?.[0]
  ?? (/^Africa/.test(zone) ? 'Africa' : /^Europe/.test(zone) ? 'Europe' : /^(Australia|Pacific)/.test(zone) ? 'Oceania' : /^America\/(Sao|Buenos|Argentina|Bogota|Lima|Santiago|Caracas)/.test(zone) ? 'South America' : /^America/.test(zone) ? 'North America' : 'Asia')
