import type { Lang } from '../core/places'
import type { Icon } from '../design/Glyph'

/** Everything the "New to this place" page shows. It ships with the app, so none of it needs a connection. */
export interface Situation { id: string; name: string; icon: Icon; /** Phrase ids from the built-in packs. */ say: string[]; hear: string[]; signs: SignId[]; tips: string[] }

export const SIGN_NAMES = { in: 'Entrance', out: 'Exit', toilet: 'Toilet', men: 'Men', women: 'Women', open: 'Open', closed: 'Closed', stop: 'No entry', danger: 'Danger', hospital: 'Hospital', pharmacy: 'Pharmacy', police: 'Police' } as const
export type SignId = keyof typeof SIGN_NAMES
const order = Object.keys(SIGN_NAMES) as SignId[]

const SIGN_ROWS = `
en|Entrance|Exit|Toilet|Men|Women|Open|Closed|No entry|Danger|Hospital|Pharmacy|Police
tl|Pasukan|Labasan|Palikuran|Lalaki|Babae|Bukas|Sarado|Bawal pumasok|Panganib|Ospital|Botika|Pulis
ceb|Agianan pasulod|Agianan pagawas|Kasilyas|Lalaki|Babaye|Abli|Sirado|Bawal mosulod|Peligro|Ospital|Botika|Pulis
es|Entrada|Salida|Baño|Hombres|Mujeres|Abierto|Cerrado|Prohibido el paso|Peligro|Hospital|Farmacia|Policía
pt|Entrada|Saída|Banheiro|Homens|Mulheres|Aberto|Fechado|Entrada proibida|Perigo|Hospital|Farmácia|Polícia
fr|Entrée|Sortie|Toilettes|Hommes|Femmes|Ouvert|Fermé|Défense d’entrer|Danger|Hôpital|Pharmacie|Police
de|Eingang|Ausgang|Toilette|Herren|Damen|Geöffnet|Geschlossen|Kein Zutritt|Gefahr|Krankenhaus|Apotheke|Polizei
it|Entrata|Uscita|Bagno|Uomini|Donne|Aperto|Chiuso|Vietato l’ingresso|Pericolo|Ospedale|Farmacia|Polizia
id|Masuk|Keluar|Toilet|Pria|Wanita|Buka|Tutup|Dilarang masuk|Bahaya|Rumah sakit|Apotek|Polisi
vi|Lối vào|Lối ra|Nhà vệ sinh|Nam|Nữ|Mở cửa|Đóng cửa|Cấm vào|Nguy hiểm|Bệnh viện|Nhà thuốc|Công an
tr|Giriş|Çıkış|Tuvalet|Bay|Bayan|Açık|Kapalı|Girilmez|Tehlike|Hastane|Eczane|Polis
ru|Вход|Выход|Туалет|Мужской|Женский|Открыто|Закрыто|Вход воспрещён|Опасно|Больница|Аптека|Полиция
zh|入口|出口|洗手间|男|女|营业中|休息|禁止入内|危险|医院|药店|警察
yue|入口|出口|洗手間|男|女|營業中|休息|不准進入|危險|醫院|藥房|警察
ja|入口|出口|お手洗い|男|女|営業中|準備中|立入禁止|危険|病院|薬局|警察
ko|입구|출구|화장실|남|여|영업 중|영업 종료|출입 금지|위험|병원|약국|경찰
th|ทางเข้า|ทางออก|ห้องน้ำ|ชาย|หญิง|เปิด|ปิด|ห้ามเข้า|อันตราย|โรงพยาบาล|ร้านขายยา|ตำรวจ
ar|مدخل|مخرج|دورة مياه|رجال|نساء|مفتوح|مغلق|ممنوع الدخول|خطر|مستشفى|صيدلية|شرطة
fa|ورود|خروج|دستشویی|مردانه|زنانه|باز|بسته|ورود ممنوع|خطر|بیمارستان|داروخانه|پلیس
ur-IN|داخلہ|خارجی راستہ|بیت الخلا|مرد|خواتین|کھلا ہے|بند ہے|داخلہ منع ہے|خطرہ|ہسپتال|دواخانہ|پولیس
hi-IN|प्रवेश|निकास|शौचालय|पुरुष|महिला|खुला है|बंद है|प्रवेश निषेध|खतरा|अस्पताल|दवाखाना|पुलिस
mr-IN|प्रवेश|बाहेर|शौचालय|पुरुष|महिला|उघडे आहे|बंद आहे|प्रवेश निषिद्ध|धोका|रुग्णालय|औषधालय|पोलीस
bn-IN|প্রবেশ|বাহির|শৌচাগার|পুরুষ|মহিলা|খোলা|বন্ধ|প্রবেশ নিষেধ|বিপদ|হাসপাতাল|ওষুধের দোকান|পুলিশ
ta-IN|நுழைவாயில்|வெளியே|கழிப்பறை|ஆண்கள்|பெண்கள்|திறந்துள்ளது|மூடப்பட்டுள்ளது|அனுமதி இல்லை|அபாயம்|மருத்துவமனை|மருந்தகம்|காவல்துறை
te-IN|ప్రవేశం|నిష్క్రమణ|మరుగుదొడ్డి|పురుషులు|మహిళలు|తెరిచి ఉంది|మూసి ఉంది|ప్రవేశం నిషేధం|ప్రమాదం|ఆసుపత్రి|మందుల దుకాణం|పోలీసు
kn-IN|ಪ್ರವೇಶ|ನಿರ್ಗಮನ|ಶೌಚಾಲಯ|ಪುರುಷರು|ಮಹಿಳೆಯರು|ತೆರೆದಿದೆ|ಮುಚ್ಚಿದೆ|ಪ್ರವೇಶ ನಿಷೇಧಿಸಲಾಗಿದೆ|ಅಪಾಯ|ಆಸ್ಪತ್ರೆ|ಔಷಧಾಲಯ|ಪೊಲೀಸ್
sw|Kuingia|Kutoka|Choo|Wanaume|Wanawake|Wazi|Imefungwa|Hakuna kuingia|Hatari|Hospitali|Duka la dawa|Polisi`
export const SIGNS: Partial<Record<Lang, Record<SignId, string>>> = Object.fromEntries(SIGN_ROWS.trim().split('\n').map(row => {
  const [lang, ...words] = row.split('|')
  return [lang, Object.fromEntries(order.map((id, i) => [id, words[i]!]))]
}))

/** Short sets for Philippine languages that have no full lesson pack yet. */
export const EXTRA: Partial<Record<Lang, Record<string, string>>> = {
  ceb: { greet0: 'Kumusta', greet1: 'Salamat', greet5: 'Palihug hinay-hinay lang og sulti', way2: 'Layo ba?', way3: 'Asa ang kasilyas?', way5: 'Dinhi ko moadto', ride2: 'Lugar lang', market0: 'Tagpila ni?', market1: 'Mahal ra kaayo', market2: 'Hangyo lang', market3: 'Usa ka kilo', food0: 'Tubig, palihug', follow0: 'Diretso lang', follow1: 'Liko sa wala', follow2: 'Liko sa tuo', follow3: 'Hulat dinhi', help0: 'Tabangi ko, palihug', help1: 'Nawala ko', help2: 'Kinahanglan ko og doktor', help3: 'Tawag og pulis' },
  ilo: { greet0: 'Kumusta', greet1: 'Agyamanak', way2: 'Adayo kadi?', way3: 'Ayan ti kasilias?', market0: 'Mano daytoy?', market1: 'Nangina unay', market3: 'Maysa a kilo', food0: 'Danum, pangngaasiyo', follow3: 'Aguray ditoy', help0: 'Tulongandak, pangngaasiyo', help1: 'Napukawak', help2: 'Kasapulak ti doktor', help3: 'Agayabkayo ti pulis' },
  hil: { greet0: 'Kamusta', greet1: 'Salamat gid', greet5: 'Hinay-hinay lang palihog', way2: 'Malayo bala?', way3: 'Diin ang kasilyas?', market0: 'Tagpila ini?', market1: 'Kamahal gid', market3: 'Isa ka kilo', food0: 'Tubig, palihog', follow0: 'Diretso lang', follow1: 'Liko sa wala', follow2: 'Liko sa tuo', follow3: 'Hulat diri', help0: 'Buligi ako, palihog', help1: 'Nadula ako', help2: 'Kinahanglan ko sang doktor', help3: 'Tawag sang pulis' },
}

export const SITUATIONS: Situation[] = [
  { id: 'market', name: 'Public market', icon: 'shopping-bag', say: ['market0', 'market1', 'market2', 'market3', 'market5', 'greet1'], hear: ['follow5'], signs: ['in', 'out', 'toilet', 'open', 'closed'], tips: ['Greet the seller before you ask the price.', 'Watch what others pay first. Bargain with a smile, and stop once you agree.', 'Bring small notes and coins.', 'Ask before you touch food or take a photo of someone.'] },
  { id: 'food', name: 'Restaurant', icon: 'coffee', say: ['food0', 'food1', 'food2', 'food3', 'way3'], hear: ['follow3'], signs: ['open', 'closed', 'toilet', 'men', 'women'], tips: ['Look at the entrance: some places seat you, others expect you to choose a table.', 'Say an allergy first, and show it in writing. A phrase alone is not enough for a serious allergy.', 'Tipping differs by country. Check the bill for a service charge before you add one.'] },
  { id: 'terminal', name: 'Terminal or station', icon: 'navigation', say: ['way0', 'way1', 'ride1', 'ride2', 'ride3', 'way5'], hear: ['follow0', 'follow1', 'follow2', 'follow3'], signs: ['in', 'out', 'stop', 'danger', 'toilet'], tips: ['Show your destination in writing, in the local script if you can.', 'Agree on the fare, or ask for the meter, before you get in.', 'Keep your bag in front of you in a crowd.', 'Buy tickets at the counter or the official machine.'] },
  { id: 'hotel', name: 'Hotel or guesthouse', icon: 'home', say: ['stay0', 'stay1', 'stay2', 'stay3', 'greet3'], hear: ['follow3', 'follow4'], signs: ['in', 'out', 'stop'], tips: ['Take a photo of the hotel’s name and address in the local script.', 'Check the exits on your floor.', 'Many hotels must see your passport. Ask for it back before you leave the desk.'] },
  { id: 'mall', name: 'Shopping centre', icon: 'tag', say: ['market0', 'way3', 'market5', 'greet1', 'help5'], hear: ['follow3'], signs: ['in', 'out', 'toilet', 'men', 'women', 'open', 'closed'], tips: ['Prices are usually fixed here.', 'Security may check bags at the door.', 'The information desk is the best place to ask, and to go if you lose someone.'] },
  { id: 'hospital', name: 'Hospital', icon: 'activity', say: ['help2', 'help0', 'help5', 'greet5', 'greet3'], hear: ['follow3', 'follow4', 'follow1', 'follow2'], signs: ['hospital', 'pharmacy', 'in', 'stop'], tips: ['In an emergency, call the number below or show “I need a doctor” to anyone near you.', 'Bring your ID, your insurance details and the names of your medicines.', 'Ask for a trained interpreter for anything medical. Do not rely on a translation app.'] },
  { id: 'office', name: 'Government office', icon: 'file-text', say: ['greet0', 'help5', 'greet4', 'greet5', 'way4'], hear: ['follow3', 'follow4'], signs: ['in', 'out', 'open', 'closed', 'stop'], tips: ['Bring originals and copies of every document.', 'Ask which queue or number you need before you wait.', 'Dress modestly, and do not take photos inside.', 'Never sign a paper that you cannot read.'] },
  { id: 'sights', name: 'Tourist destination', icon: 'camera', say: ['way4', 'way2', 'way3', 'greet1', 'market5'], hear: ['follow0', 'follow1', 'follow2'], signs: ['in', 'out', 'stop', 'danger', 'open', 'closed'], tips: ['At a place of worship, cover shoulders and knees, and look for shoes left at the door.', 'Ask before you photograph people or ceremonies.', 'Use official guides and ticket counters.', 'Do not touch or climb on old structures.'] },
  { id: 'home', name: 'Residential area', icon: 'user', say: ['greet0', 'help1', 'way4', 'way5', 'greet1'], hear: ['follow0', 'follow1', 'follow2'], signs: ['stop', 'danger'], tips: ['Greet people first, then ask.', 'A small shop is a good place to ask the way.', 'Do not photograph homes or children.', 'Keep your voice down in the evening.'] },
  { id: 'unknown', name: 'I do not know where I am', icon: 'map-pin', say: ['help1', 'help0', 'way4', 'help5', 'help3'], hear: ['follow0', 'follow1', 'follow2', 'follow3'], signs: ['police', 'hospital', 'out', 'danger'], tips: ['Stop somewhere bright and busy.', 'Look for a shop, hotel, station or police post and show them your phone.', 'Street signs and shop fronts name the area. Read them with Scan.', 'Save battery, and tell someone where you were last.'] },
]

/** What people in most of the places that use this language would notice. Kept short, because customs differ inside every country. */
export const CUSTOMS: Partial<Record<Lang, string>> = {
  tl: 'Add “po” when you speak to elders and strangers. It shows respect.', ceb: 'A smile and a raised eyebrow often mean yes.',
  ja: 'A small bow works as a greeting. Keep your voice low on trains, and do not tip.', ko: 'Give and take things with both hands when the other person is older.',
  zh: 'Offer and take cards or gifts with both hands.', yue: 'In busy cafés you may share a table with strangers.', th: 'Do not touch anyone’s head, and do not point your feet at people or at Buddha images.',
  vi: 'Give and take things with both hands to show respect.', id: 'Use your right hand to give, take and eat.', ar: 'Use your right hand to give, take and eat. Let the other person offer a handshake first.',
  fa: 'People may refuse payment out of politeness. Offer it again.', tr: 'Take off your shoes when you enter a home.', 'hi-IN': 'Use your right hand to give, take and eat. Take off your shoes at temples and homes.',
  fr: 'Say “Bonjour” when you enter a shop, before you ask for anything.', de: 'Wait for the green light when you cross, and be on time.', es: 'Dinner is often late, and shops may close in the afternoon.',
  it: 'Cover your shoulders and knees in churches.', pt: 'Greet people with “Bom dia” or “Boa tarde” before you ask.', ru: 'Take off your shoes when you enter a home.', sw: 'Take time to greet people properly before you ask a question.',
}

/** Emergency numbers. Checked against each country's published numbers from general knowledge, so the page asks people to confirm them on arrival. */
export const EMERGENCY: [country: string, numbers: string, langs: Lang[]][] = [
  ['Philippines', '911', ['tl', 'ceb', 'ilo', 'hil']], ['India', '112', ['hi-IN', 'bn-IN', 'ta-IN', 'te-IN', 'mr-IN', 'kn-IN', 'gu-IN', 'ml-IN', 'pa-IN', 'od-IN', 'as-IN']],
  ['European Union', '112', ['es', 'fr', 'de', 'it', 'pt', 'nl', 'sv', 'pl', 'el', 'fi']], ['United Kingdom', '999 or 112', ['en']], ['United States and Canada', '911', ['en', 'es', 'fr']], ['Australia', '000', ['en']],
  ['Japan', '110 police · 119 fire and ambulance', ['ja']], ['South Korea', '112 police · 119 fire and ambulance', ['ko']], ['Mainland China', '110 police · 120 ambulance · 119 fire', ['zh', 'wuu']], ['Hong Kong', '999', ['yue']],
  ['Thailand', '191 police · 1669 ambulance', ['th']], ['Vietnam', '113 police · 115 ambulance · 114 fire', ['vi']], ['Indonesia', '112 or 110 police', ['id']], ['Türkiye', '112', ['tr']], ['Russia', '112', ['ru']],
  ['Brazil', '190 police · 192 ambulance · 193 fire', ['pt']], ['Mexico', '911', ['es']], ['Pakistan', '15 police · 1122 rescue', ['ur-IN', 'pnb']], ['Iran', '110 police · 115 ambulance', ['fa']],
  ['United Arab Emirates', '999 police · 998 ambulance', ['ar']], ['Egypt', '122 police · 123 ambulance', ['ar', 'arz']], ['Kenya', '999 or 112', ['sw']],
]
