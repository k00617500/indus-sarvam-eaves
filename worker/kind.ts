/**
 * The word check for everything people write to each other. It runs on the server, so it cannot be skipped,
 * and again in the app, so a person hears about it before sending. No list catches everything, so report, block
 * and mute stand behind it.
 */
export type Unkind = 'sexual' | 'harsh' | 'threat' | 'contact'

// Whole words. A star at the end also catches longer forms of the word.
const SEXUAL = 'dickpic* noods* porn* sex sexy sexual* nude* naked boobs tits titties penis vagina pussy dildo horny orgasm* blowjob* handjob* cum cumming masturbat* hentai onlyfans rape* rapist* molest* pedo* incest kantot* kantutan jakol* tamod titi pepe puki puday iyot* burat* libog* malibog hubad chupa* pokpok hubo porno sexo desnud* tetas verga polla concha cojer coger follar puta putas putita chut chudai lund lauda loda randi bhosdi* bhosad* gaand gand ngentot* memek kontol bokep जिस्मफरोशी सेक्स नंगा नंगी चुदाई चूत लंड लौड़ा रंडी गांड секс порно сука шлюха ポルノ セックス エッチ 섹스 야동 色情 做爱 裸照'
const HARSH = 'stfu fuck* fvck* fcuk* phuck* fuk fuking fukin motherfuck* shit* bullshit bitch* bastard* asshole* arsehole* dickhead* dick dumbass* jackass* slut* whore* cunt* wanker* twat* moron* retard* faggot* fag fags dyke tranny nigger* nigga* chink* gook* spic kike paki pakis coon tangina* putangina* putang* tarantado* gago gaga ulol ulul inutil hayop* leche letse punyeta* hinayupak* bwisit pakshet pakyu* buang yawa pisti animala mierda pendejo* cabron* imbecil* maricon* chinga* gilipollas merde connard* salope* encule* scheisse arschloch fotze caralho filho-da-puta stronzo* vaffanculo puttana madarchod* behenchod* bhenchod* chutiya* harami* kamina kamine kutta kutte saala haramzada* bakchod* anjing bangsat* goblok* tolol asu жопа блядь хуй пидор* मादरचोद बहनचोद चूतिया हरामी कमीना कुत्ता कुत्ते साला ਕੁੱਤਾ バカ野郎 死ね 씨발 개새끼 병신 傻逼 操你妈 他妈的'
const THREAT = ['kill (you|yourself|urself|u)', 'kys', 'hurt you', 'beat you up', 'you should die', 'go die', 'hope you die', 'i will find you', 'i know where you live', 'papatayin (kita|ka)', 'mamatay ka( na)?', 'patayin (kita|ka)', 'sasaktan kita', 'patyon (ko|tika) (ikaw|ka)', 'te voy a matar', 'matate', 'je vais te tuer', 'jaan se maar', 'maar (dunga|dalunga|daalunga)', 'mar ja', 'मार (दूंगा|दूँगा|डालूंगा|डालूँगा)', 'मर जा']
const INSULT = ['(you are|youre|ur|you re) (so |such an? |an? )?(ugly|stupid|worthless|idiot|dumb|fat|loser|disgusting|useless|pathetic)', '(ang )?(bobo|tanga|pangit|tanga tanga) (mo|ka|nyo|niyo)', 'ang (bobo|tanga|pangit)', 'nobody (likes|wants|loves) you', 'everyone hates you', 'shut up', 'i hate you', 'tum (pagal|bewakoof|bewkoof) ho', 'send (me )?(nudes|pics of your body)', 'eres (un |una )?(idiota|estupid[oa]|fe[oa])']
const CONTACT = [/https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|io|me|ly|xyz|ru|info|app|link|site|online|co|ph|in)\b/i, /[^\s@]+@[^\s@]+\.[a-z]{2,}/i, /(?:\+?\p{Nd}[\s().-]*){8,}/u, /\b[a-z0-9-]+\s*(\.|\bdot\b)\s*(com|net|me|ly|gg)\b/i, /\b(ig|insta|instagram|fb|facebook|tg|snap|discord|viber)\s*(:|@|\bis\b|\bko\b)\s*\S/i, /\b(whats\s?app|telegram|snapchat|viber|wechat|discord|messenger) (me|ko|mo|id|number|is)\b/i]

const LEET: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '€': 'e' }
/** Cyrillic and Greek letters that look Latin, swapped only inside words that also hold Latin letters. */
const TWINS: Record<string, string> = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', к: 'k', ѕ: 's', н: 'h', т: 't', м: 'm', в: 'b', ο: 'o', α: 'a', ν: 'v', υ: 'u', ι: 'i', κ: 'k' }
const untwin = (s: string) => s.replace(/\p{L}+/gu, w => (/[a-z]/.test(w) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(w) ? [...w].map(ch => TWINS[ch] ?? ch).join('') : w))
const fold = (s: string) => untwin(plainFold(s))
const plainFold = (s: string) => s.normalize('NFKD').replace(/(?<=\p{Script=Latin})\p{M}/gu, '').normalize('NFC').toLowerCase().replace(/\p{Default_Ignorable_Code_Point}/gu, '')
/** Letters written instead of other letters, only inside words, so "10 sex" and "4 am" stay as they are. */
const unleet = (s: string) => s.replace(/[\p{L}\p{N}@$!€*]+/gu, w => (/\p{L}/u.test(w) ? w.replace(/[013457@$!€](?=.)|(?<=\p{L})[013457@$€]$/gu, x => LEET[x]!) : w)).replace(/[^\p{L}\p{M}\p{N}*]+/gu, ' ').trim()
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** "fuuuck" is still the word, but "as" is not a short form of a longer one. */
const rule = (w: string) => { const open = w.endsWith('*'); return [...fold(w.replace(/\*$/, '')).replace(/-/g, ' ')].map(ch => (/\p{L}/u.test(ch) ? escape(ch) + '+' : escape(ch))).join('') + (open ? '[\\p{L}\\p{M}]*' : '') }
const wall = (list: string[]) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${list.join('|')})(?![\\p{L}\\p{M}\\p{N}])`, 'u')
const words = (s: string) => s.split(' ').filter(Boolean)
const RULES = { sexual: wall(words(SEXUAL).map(rule)), harsh: wall([...words(HARSH).map(rule), ...INSULT]), threat: wall(THREAT) }
/** Scripts written without spaces are searched anywhere in the line. */
const RUN = [...words(SEXUAL), ...words(HARSH)].filter(w => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(w))
const STARRED = words(SEXUAL + ' ' + HARSH).map(w => fold(w.replace(/\*$/, ''))).filter(w => /^[a-z]{4,}$/.test(w))

/** What is wrong with a line, or an empty answer when it is fine. `links` allows addresses, for public posts. */
export function unkind(text: string, links = false): Unkind | '' {
  const base = unleet(fold(text))
  if (!base && !text.trim()) return ''
  // "f u c k" becomes one word.
  const joined = base.replace(/(?<![\p{L}\p{M}\p{N}])(?:\p{L} ){2,}\p{L}(?![\p{L}\p{M}\p{N}])/gu, m => m.replace(/ /g, ''))
  for (const s of new Set([base.replace(/\*/g, ''), joined.replace(/\*/g, '')])) {
    if (RULES.threat.test(s)) return 'threat'
    if (RULES.sexual.test(s)) return 'sexual'
    if (RULES.harsh.test(s) || RUN.some(w => s.includes(w))) return 'harsh'
  }
  // "f*ck": a star stands for one letter.
  for (const w of base.split(' ')) if (/^[a-z]+\*+[a-z*]*$/.test(w) && w.length > 3) { const r = new RegExp('^' + w.replace(/\*/g, '[a-z]') + '$'); if (STARRED.some(x => r.test(x) || r.test(x.slice(0, w.length)))) return 'harsh' }
  return !links && CONTACT.some(r => r.test(text.replace(/\b\d{4}-\d\d-\d\d\b/g, ' '))) ? 'contact' : ''
}
export const WHY_UNKIND: Record<Unkind, string> = {
  sexual: 'Sexual words are not allowed here.', harsh: 'That could hurt someone. Say it in a kinder way.', threat: 'Threats are not allowed here.', contact: 'For your safety, links, email addresses and phone numbers cannot be sent.',
}
