import { WORLD_ROWS } from './world/packs'
import type { Lang } from '../core/places'

export const SCENES = {
  greet: 'Greetings and introductions', way: 'Directions', ride: 'Autos and buses', market: 'Market and bargaining',
  food: 'Meals', stay: 'Rooms and landlords', follow: 'Instructions you will hear', help: 'Help and emergencies',
} as const
export type Scene = keyof typeof SCENES
export const SCENE_IDS = Object.keys(SCENES) as Scene[]

export interface Said { native: string; roman: string }
export interface Phrase { id: string; scene: Scene; en: string; fil: string; register: 'polite' | 'neutral' }

const INDIAN_PACKS = ['hi-IN', 'ta-IN', 'bn-IN', 'te-IN', 'mr-IN', 'kn-IN'] as const satisfies readonly Lang[]

// Each row: scene | English | Filipino | then native=romanised for Hindi, Tamil, Bengali, Telugu, Marathi, Kannada.
const ROWS = `
greet|Hello|Kumusta po|नमस्ते=namaste|வணக்கம்=vanakkam|নমস্কার=nomoshkar|నమస్కారం=namaskaaram|नमस्कार=namaskaar|ನಮಸ್ಕಾರ=namaskaara
greet|Thank you|Salamat po|धन्यवाद=dhanyavaad|நன்றி=nandri|ধন্যবাদ=dhonnobaad|ధన్యవాదాలు=dhanyavaadaalu|धन्यवाद=dhanyavaad|ಧನ್ಯವಾದಗಳು=dhanyavaadagalu
greet|How are you?|Kumusta po kayo?|आप कैसे हैं?=aap kaise hain?|எப்படி இருக்கீங்க?=eppadi irukkeenga?|আপনি কেমন আছেন?=apni kemon achhen?|మీరు ఎలా ఉన్నారు?=meeru ela unnaaru?|तुम्ही कसे आहात?=tumhi kase aahaat?|ಹೇಗಿದ್ದೀರಿ?=hegiddeeri?
greet|My name is Ana|Ako po si Ana|मेरा नाम आना है=mera naam Ana hai|என் பெயர் ஆனா=en peyar Ana|আমার নাম আনা=amar naam Ana|నా పేరు ఆనా=naa peru Ana|माझं नाव आना आहे=maajha naav Ana aahe|ನನ್ನ ಹೆಸರು ಆನಾ=nanna hesaru Ana
greet|I do not speak this language well|Hindi po ako gaanong marunong sa wikang ito|मुझे यह भाषा ठीक से नहीं आती=mujhe yah bhasha theek se nahin aati|எனக்கு இந்த மொழி சரியாகத் தெரியாது=enakku indha mozhi sariyaaga theriyaadhu|আমি এই ভাষা ভালো জানি না=ami ei bhasha bhalo jani na|నాకు ఈ భాష బాగా రాదు=naaku ee bhaasha baagaa raadu|मला ही भाषा नीट येत नाही=mala hi bhasha neet yet naahi|ನನಗೆ ಈ ಭಾಷೆ ಚೆನ್ನಾಗಿ ಬರುವುದಿಲ್ಲ=nanage ee bhaashe chennaagi baruvudilla
greet|Please speak slowly|Pakibagalan po ang pagsasalita|कृपया धीरे बोलिए=kripya dheere boliye|கொஞ்சம் மெதுவாகப் பேசுங்கள்=konjam medhuvaaga pesungal|একটু আস্তে বলুন=ektu aaste bolun|కొంచెం నెమ్మదిగా మాట్లాడండి=konchem nemmadigaa maatlaadandi|कृपया हळू बोला=krupaya halu bola|ದಯವಿಟ್ಟು ನಿಧಾನವಾಗಿ ಮಾತನಾಡಿ=dayavittu nidhaanavaagi maatanaadi
way|Where is the bus stop?|Nasaan po ang sakayan ng bus?|बस स्टॉप कहाँ है?=bas stop kahaan hai?|பஸ் ஸ்டாப் எங்கே இருக்கு?=bas staap enge irukku?|বাস স্টপ কোথায়?=bas stop kothay?|బస్ స్టాప్ ఎక్కడ ఉంది?=bas staap ekkada undi?|बस स्टॉप कुठे आहे?=bas stop kuthe aahe?|ಬಸ್ ನಿಲ್ದಾಣ ಎಲ್ಲಿದೆ?=bas nildaana ellide?
way|How do I get to the railway station?|Paano po pumunta sa istasyon ng tren?|रेलवे स्टेशन कैसे जाऊँ?=railway station kaise jaoon?|ரயில் நிலையத்துக்கு எப்படிப் போவது?=rayil nilaiyathukku eppadi povadhu?|রেল স্টেশনে কীভাবে যাব?=rel steshone kibhabe jabo?|రైల్వే స్టేషన్‌కి ఎలా వెళ్ళాలి?=railway steshanki elaa vellaali?|रेल्वे स्टेशनला कसं जायचं?=railway steshanla kasa jaaycha?|ರೈಲ್ವೆ ನಿಲ್ದಾಣಕ್ಕೆ ಹೇಗೆ ಹೋಗುವುದು?=railway nildaanakke hege hoguvudu?
way|Is it far?|Malayo po ba?|क्या यह दूर है?=kya yah door hai?|ரொம்ப தூரமா?=romba dhooramaa?|এটা কি দূরে?=eta ki dure?|అది దూరమా?=adi dooramaa?|ते लांब आहे का?=te laamb aahe kaa?|ಅದು ದೂರವೇ?=adu doorave?
way|Where is the toilet?|Nasaan po ang banyo?|शौचालय कहाँ है?=shauchalay kahaan hai?|கழிப்பறை எங்கே?=kazhippurai enge?|টয়লেট কোথায়?=toilet kothay?|టాయిలెట్ ఎక్కడ ఉంది?=toilet ekkada undi?|शौचालय कुठे आहे?=shauchalay kuthe aahe?|ಶೌಚಾಲಯ ಎಲ್ಲಿದೆ?=shauchaalaya ellide?
way|Can you show me on the map?|Maituturo po ba ninyo sa mapa?|नक्शे पर दिखाइए=nakshe par dikhaiye|வரைபடத்தில் காட்ட முடியுமா?=varaipadathil kaatta mudiyumaa?|ম্যাপে একটু দেখাবেন?=myape ektu dekhaben?|మ్యాప్‌లో చూపించగలరా?=myaaplo choopinchagalaraa?|नकाशावर दाखवता का?=nakaashaavar daakhavata kaa?|ನಕ್ಷೆಯಲ್ಲಿ ತೋರಿಸುತ್ತೀರಾ?=nakshheyalli thorisuttiraa?
way|I am going here|Dito po ako pupunta|मुझे यहाँ जाना है=mujhe yahaan jaana hai|நான் இங்கே போகணும்=naan inge poganum|আমি এখানে যাব=ami ekhane jabo|నేను ఇక్కడికి వెళ్ళాలి=nenu ikkadiki vellaali|मला इथे जायचं आहे=mala ithe jaaycha aahe|ನಾನು ಇಲ್ಲಿಗೆ ಹೋಗಬೇಕು=naanu illige hogabeku
ride|Please go by the meter|Metro po sana ang bayad|मीटर से चलिए=meter se chaliye|மீட்டர் போடுங்க=meettar podunga|মিটারে চলুন=mitare cholun|మీటర్ వేయండి=meetar veyandi|मीटरने चला=meetarne chala|ಮೀಟರ್ ಹಾಕಿ=meetar haaki
ride|How much to go there?|Magkano po papunta roon?|वहाँ जाने का कितना लगेगा?=vahaan jaane ka kitna lagega?|அங்கே போக எவ்வளவு?=ange poga evvalavu?|ওখানে যেতে কত লাগবে?=okhane jete koto lagbe?|అక్కడికి వెళ్ళడానికి ఎంత?=akkadiki velladaaniki enta?|तिथे जायला किती होतील?=tithe jaayla kiti hoteel?|ಅಲ್ಲಿಗೆ ಹೋಗಲು ಎಷ್ಟು?=allige hogalu eshtu?
ride|Please stop here|Para po rito|यहीं रोक दीजिए=yaheen rok deejiye|இங்கே நிறுத்துங்க=inge niruthunga|এখানে থামান=ekhane thaman|ఇక్కడ ఆపండి=ikkada aapandi|इथे थांबवा=ithe thaambva|ಇಲ್ಲಿ ನಿಲ್ಲಿಸಿ=illi nillisi
ride|Does this bus go to the market?|Dumadaan po ba ito sa palengke?|क्या यह बस बाज़ार जाती है?=kya yah bas bazaar jaati hai?|இந்த பஸ் சந்தைக்குப் போகுமா?=indha bas sandhaikku pogumaa?|এই বাস কি বাজারে যায়?=ei bas ki bajare jay?|ఈ బస్సు మార్కెట్‌కి వెళ్తుందా?=ee bassu maarketki veltundaa?|ही बस बाजारात जाते का?=hi bas baajaaraat jaate kaa?|ಈ ಬಸ್ ಮಾರುಕಟ್ಟೆಗೆ ಹೋಗುತ್ತದೆಯೇ?=ee bas maarukattege hoguttadeye?
market|How much is this?|Magkano po ito?|यह कितने का है?=yah kitne ka hai?|இது எவ்வளவு?=idhu evvalavu?|এটার দাম কত?=etar daam koto?|ఇది ఎంత?=idi enta?|हे कितीला आहे?=he kitila aahe?|ಇದು ಎಷ್ಟು?=idu eshtu?
market|That is too expensive|Ang mahal po naman|बहुत महंगा है=bahut mehenga hai|ரொம்ப விலை அதிகம்=romba vilai adhigam|অনেক দাম=onek daam|చాలా ఖరీదు=chaalaa khareedu|खूप महाग आहे=khoop mahaag aahe|ತುಂಬಾ ದುಬಾರಿ=tumbaa dubaari
market|Please reduce the price|Tawad naman po|थोड़ा कम कीजिए=thoda kam keejiye|கொஞ்சம் குறைத்துக் கொடுங்க=konjam kuraithu kodunga|একটু কম করুন=ektu kom korun|కొంచెం తగ్గించండి=konchem tagginchandi|थोडं कमी करा=thoda kami kara|ಸ್ವಲ್ಪ ಕಡಿಮೆ ಮಾಡಿ=svalpa kadime maadi
market|I will take one kilo|Isang kilo po|एक किलो दे दीजिए=ek kilo de deejiye|ஒரு கிலோ கொடுங்க=oru kilo kodunga|এক কেজি দিন=ek keji din|ఒక కిలో ఇవ్వండి=oka kilo ivvandi|एक किलो द्या=ek kilo dya|ಒಂದು ಕಿಲೋ ಕೊಡಿ=ondu kilo kodi
market|Do you accept UPI?|Tumatanggap po ba kayo ng UPI?|क्या यूपीआई चलेगा?=kya UPI chalega?|UPI வாங்குவீங்களா?=UPI vaanguveengalaa?|UPI চলবে?=UPI cholbe?|UPI తీసుకుంటారా?=UPI teesukuntaaraa?|UPI चालेल का?=UPI chaalel kaa?|UPI ನಡೆಯುತ್ತದೆಯೇ?=UPI nadeyuttadeye?
market|I do not want it|Ayoko po niyan|मुझे नहीं चाहिए=mujhe nahin chahiye|எனக்கு வேண்டாம்=enakku vendaam|আমার লাগবে না=amar lagbe na|నాకు వద్దు=naaku vaddu|मला नको=mala nako|ನನಗೆ ಬೇಡ=nanage beda
food|Water, please|Tubig po|पानी दीजिए=paani deejiye|தண்ணீர் கொடுங்க=thanneer kodunga|একটু জল দিন=ektu jol din|నీళ్ళు ఇవ్వండి=neellu ivvandi|पाणी द्या=paani dya|ನೀರು ಕೊಡಿ=neeru kodi
food|Not too spicy, please|Huwag po masyadong maanghang|कम तीखा बनाइए=kam teekha banaiye|காரம் கம்மியா போடுங்க=kaaram kammiyaa podunga|ঝাল কম দেবেন=jhaal kom deben|కారం తక్కువ వేయండి=kaaram takkuva veyandi|तिखट कमी करा=tikhat kami kara|ಖಾರ ಕಡಿಮೆ ಹಾಕಿ=khaara kadime haaki
food|I do not eat meat|Hindi po ako kumakain ng karne|मैं मांस नहीं खाती=main maans nahin khaati|நான் இறைச்சி சாப்பிட மாட்டேன்=naan iraichi saappida maatten|আমি মাংস খাই না=ami mangsho khai na|నేను మాంసం తినను=nenu maamsam tinanu|मी मांस खात नाही=mee maans khaat naahi|ನಾನು ಮಾಂಸ ತಿನ್ನುವುದಿಲ್ಲ=naanu maamsa tinnuvudilla
food|The bill, please|Ang bill po|बिल दीजिए=bil deejiye|பில் கொடுங்க=bil kodunga|বিলটা দিন=bilta din|బిల్లు ఇవ్వండి=billu ivvandi|बिल द्या=bil dya|ಬಿಲ್ ಕೊಡಿ=bil kodi
stay|Is there a room for rent?|May paupahan po bang kuwarto?|क्या कोई कमरा किराए पर है?=kya koi kamra kiraaye par hai?|வாடகைக்கு அறை இருக்கா?=vaadagaikku arai irukkaa?|ভাড়ার ঘর আছে?=bharar ghor achhe?|అద్దెకు గది ఉందా?=addeku gadi undaa?|भाड्याने खोली आहे का?=bhaadyaane kholi aahe kaa?|ಬಾಡಿಗೆಗೆ ಕೋಣೆ ಇದೆಯೇ?=baadigege kone ideye?
stay|What is the monthly rent?|Magkano po ang upa kada buwan?|महीने का किराया कितना है?=maheene ka kiraaya kitna hai?|மாத வாடகை எவ்வளவு?=maadha vaadagai evvalavu?|মাসে ভাড়া কত?=mashe bhara koto?|నెల అద్దె ఎంత?=nela adde enta?|महिन्याचं भाडं किती आहे?=mahinyacha bhaada kiti aahe?|ತಿಂಗಳ ಬಾಡಿಗೆ ಎಷ್ಟು?=tingala baadige eshtu?
stay|There is no water|Wala pong tubig|पानी नहीं आ रहा है=paani nahin aa raha hai|தண்ணீர் வரவில்லை=thanneer varavillai|জল আসছে না=jol ashchhe na|నీళ్ళు రావడం లేదు=neellu raavadam ledu|पाणी येत नाही=paani yet naahi|ನೀರು ಬರುತ್ತಿಲ್ಲ=neeru baruttilla
stay|The fan is not working|Sira po ang bentilador|पंखा काम नहीं कर रहा=pankha kaam nahin kar raha|மின்விசிறி வேலை செய்யவில்லை=minvisiri velai seyyavillai|পাখা চলছে না=pakha cholchhe na|ఫ్యాన్ పని చేయడం లేదు=fyaan pani cheyadam ledu|पंखा चालत नाही=pankha chaalat naahi|ಫ್ಯಾನ್ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ=fyaan kelasa maaduttilla
follow|Go straight|Dumiretso po|सीधे जाइए=seedhe jaiye|நேரா போங்க=neraa ponga|সোজা যান=soja jan|నేరుగా వెళ్ళండి=nerugaa vellandi|सरळ जा=saral ja|ನೇರವಾಗಿ ಹೋಗಿ=neravaagi hogi
follow|Turn left|Kumaliwa po|बाएँ मुड़िए=baayen mudiye|இடது பக்கம் திரும்புங்க=idadhu pakkam thirumbunga|বাঁ দিকে ঘুরুন=baa dike ghurun|ఎడమ వైపు తిరగండి=edama vaipu tiragandi|डावीकडे वळा=daaveekade vala|ಎಡಕ್ಕೆ ತಿರುಗಿ=edakke tirugi
follow|Turn right|Kumanan po|दाएँ मुड़िए=daayen mudiye|வலது பக்கம் திரும்புங்க=valadhu pakkam thirumbunga|ডান দিকে ঘুরুন=daan dike ghurun|కుడి వైపు తిరగండి=kudi vaipu tiragandi|उजवीकडे वळा=ujaveekade vala|ಬಲಕ್ಕೆ ತಿರುಗಿ=balakke tirugi
follow|Wait here|Maghintay po rito|यहाँ रुकिए=yahaan rukiye|இங்கே காத்திருங்க=inge kaathirunga|এখানে অপেক্ষা করুন=ekhane opekkha korun|ఇక్కడ ఉండండి=ikkada undandi|इथे थांबा=ithe thaamba|ಇಲ್ಲಿ ಕಾಯಿರಿ=illi kaayiri
follow|Come tomorrow|Bumalik po kayo bukas|कल आइए=kal aaiye|நாளைக்கு வாங்க=naalaikku vaanga|কাল আসুন=kaal ashun|రేపు రండి=repu randi|उद्या या=udya ya|ನಾಳೆ ಬನ್ನಿ=naale banni
follow|Give exact change|Barya lang po|खुले पैसे दीजिए=khule paise deejiye|சில்லறை கொடுங்க=sillarai kodunga|খুচরো দিন=khuchro din|చిల్లర ఇవ్వండి=chillara ivvandi|सुटे पैसे द्या=sute paise dya|ಚಿಲ್ಲರೆ ಕೊಡಿ=chillare kodi
help|Please help me|Tulungan po ninyo ako|मेरी मदद कीजिए=meri madad keejiye|எனக்கு உதவி செய்யுங்க=enakku udhavi seyyunga|আমাকে সাহায্য করুন=amake shahajjo korun|నాకు సహాయం చేయండి=naaku sahaayam cheyandi|मला मदत करा=mala madat kara|ನನಗೆ ಸಹಾಯ ಮಾಡಿ=nanage sahaaya maadi
help|I am lost|Naliligaw po ako|मैं रास्ता भूल गई हूँ=main raasta bhool gayi hoon|நான் வழி தவறிவிட்டேன்=naan vazhi thavarivitten|আমি রাস্তা হারিয়েছি=ami rasta hariyechhi|నేను దారి తప్పాను=nenu daari tappaanu|मी रस्ता चुकले आहे=mee rasta chukle aahe|ನಾನು ದಾರಿ ತಪ್ಪಿದ್ದೇನೆ=naanu daari tappiddene
help|I need a doctor|Kailangan ko po ng doktor|मुझे डॉक्टर चाहिए=mujhe doctor chahiye|எனக்கு டாக்டர் வேண்டும்=enakku daaktar vendum|আমার ডাক্তার দরকার=amar daktar dorkar|నాకు డాక్టర్ కావాలి=naaku daaktar kaavaali|मला डॉक्टर हवा आहे=mala daaktar hava aahe|ನನಗೆ ವೈದ್ಯರು ಬೇಕು=nanage vaidyaru beku
help|Call the police|Tumawag po kayo ng pulis|पुलिस को बुलाइए=police ko bulaiye|போலீஸைக் கூப்பிடுங்க=poleesai kooppidunga|পুলিশ ডাকুন=pulish dakun|పోలీసులను పిలవండి=poleesulanu pilavandi|पोलिसांना बोलवा=polisaanna bolva|ಪೊಲೀಸರನ್ನು ಕರೆಯಿರಿ=poleesarannu kareyiri
help|I lost my phone|Nawala po ang telepono ko|मेरा फ़ोन खो गया है=mera phone kho gaya hai|என் ஃபோன் தொலைந்துவிட்டது=en fon tholaindhuvittadhu|আমার ফোন হারিয়ে গেছে=amar fon hariye gechhe|నా ఫోన్ పోయింది=naa fon poyindi|माझा फोन हरवला आहे=maajha fon haravla aahe|ನನ್ನ ಫೋನ್ ಕಳೆದುಹೋಗಿದೆ=nanna fon kaledu hogide
help|Does anyone speak English?|May marunong po bang mag-Ingles?|क्या कोई अंग्रेज़ी बोलता है?=kya koi angrezi bolta hai?|யாருக்காவது ஆங்கிலம் தெரியுமா?=yaarukkaavadhu aangilam theriyumaa?|কেউ কি ইংরেজি জানেন?=keu ki ingreji janen?|ఎవరికైనా ఇంగ్లీష్ వచ్చా?=evarikainaa inglish vachchaa?|कोणाला इंग्रजी येतं का?=konaala ingraji yeta kaa?|ಯಾರಿಗಾದರೂ ಇಂಗ್ಲಿಷ್ ಬರುತ್ತದೆಯೇ?=yaarigaadaroo inglish baruttadeye?`

const seen: Partial<Record<Scene, number>> = {}
const table = ROWS.trim().split('\n').map(line => {
  const [scene, en, fil, ...said] = line.split('|') as [Scene, string, string, ...string[]]
  const n = seen[scene] ?? 0
  seen[scene] = n + 1
  return { phrase: { id: `${scene}${n}`, scene, en, fil, register: 'polite' } as Phrase, said }
})
export const PHRASES: Phrase[] = table.map(t => t.phrase)

const ids = table.map(t => t.phrase.id)
const fromLines = (text: string) => Object.fromEntries(text.trim().split('\n').map((line, i) => {
  const [native, roman] = line.split('=') as [string, string?]
  return [ids[i]!, { native, roman: roman ?? native }]
}))

export const PACKS: Partial<Record<Lang, Record<string, Said>>> = {
  ...Object.fromEntries(INDIAN_PACKS.map((lang, i) => [
    lang, Object.fromEntries(table.map(t => { const [native, roman] = t.said[i]!.split('=') as [string, string]; return [t.phrase.id, { native, roman }] })),
  ])),
  ...Object.fromEntries(Object.entries(WORLD_ROWS).map(([lang, rows]) => [lang, fromLines(rows)])),
  en: Object.fromEntries(table.map(t => [t.phrase.id, { native: t.phrase.en, roman: t.phrase.en }])),
  tl: Object.fromEntries(table.map(t => [t.phrase.id, { native: t.phrase.fil, roman: t.phrase.fil }])),
}
/** Languages with a phrase pack built into the app: no key and no internet needed. */
export const PACK_LANGS = Object.keys(PACKS) as Lang[]
