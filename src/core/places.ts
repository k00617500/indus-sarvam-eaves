/** Languages Sarvam can hear, translate (Mayura) and speak (Bulbul). */
export const INDIAN = {
  'hi-IN': 'Hindi', 'bn-IN': 'Bengali', 'ta-IN': 'Tamil', 'te-IN': 'Telugu', 'mr-IN': 'Marathi',
  'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam', 'pa-IN': 'Punjabi', 'od-IN': 'Odia',
} as const
/** Every language a person can choose to learn. What eaves can do with each is in `support`. */
export const LANGUAGES = {
  ...INDIAN,
  ceb: 'Cebuano', hil: 'Hiligaynon', ilo: 'Ilocano', it: 'Italian', nl: 'Dutch', sv: 'Swedish', pl: 'Polish', uk: 'Ukrainian', el: 'Greek', ms: 'Malay', he: 'Hebrew', fi: 'Finnish',
  en: 'English', zh: 'Mandarin Chinese', es: 'Spanish', ar: 'Modern Standard Arabic', fr: 'French', pt: 'Portuguese', id: 'Indonesian',
  'ur-IN': 'Urdu', ru: 'Russian', de: 'German', ja: 'Japanese', pcm: 'Nigerian Pidgin', arz: 'Egyptian Arabic', vi: 'Vietnamese',
  sw: 'Swahili', ha: 'Hausa', tr: 'Turkish', pnb: 'Western Punjabi', tl: 'Tagalog', yue: 'Cantonese', wuu: 'Wu Chinese', fa: 'Persian (Farsi)',
  ko: 'Korean', am: 'Amharic', th: 'Thai',
  'as-IN': 'Assamese', 'mai-IN': 'Maithili', bho: 'Bhojpuri', raj: 'Rajasthani', 'ks-IN': 'Kashmiri', 'kok-IN': 'Konkani',
} as const
export type Lang = keyof typeof LANGUAGES
export type IndianLang = keyof typeof INDIAN
/** A language eaves knows how to teach or list. */
export const isLang = (code: string): code is Lang => Object.hasOwn(LANGUAGES, code)
/** One of the ten with translation, voice and speech checks. */
export const isIndian = (code: string): code is IndianLang => Object.hasOwn(INDIAN, code)

/** The thirty most spoken languages and ten more from India, in the order the owner listed them. */
export const MOST_SPOKEN: Lang[] = [
  'en', 'zh', 'hi-IN', 'es', 'ar', 'fr', 'bn-IN', 'pt', 'id', 'ur-IN', 'ru', 'de', 'ja', 'pcm', 'arz', 'mr-IN', 'vi', 'te-IN', 'sw', 'ha',
  'tr', 'pnb', 'tl', 'ta-IN', 'yue', 'wuu', 'fa', 'ko', 'am', 'th',
  'kn-IN', 'ml-IN', 'gu-IN', 'od-IN', 'as-IN', 'mai-IN', 'bho', 'raj', 'ks-IN', 'kok-IN',
]

/**
 * Rough starting guesses of what you hear in public in each place. These are
 * hand-set priors, not census figures; what the microphone hears soon outweighs them.
 */
export const PLACES: Record<string, Partial<Record<Lang, number>>> = {
  Worldwide: { en: .8 }, Manila: { tl: .7, en: .25 }, Tokyo: { ja: .9 }, Paris: { fr: .9 }, Nairobi: { sw: .65, en: .3 },
  'Mexico City': { es: .95 }, London: { en: .95 }, Sydney: { en: .95 }, 'São Paulo': { pt: .95 },
  Beijing: { zh: .95 }, 'Hong Kong': { yue: .8, zh: .1 }, Seoul: { ko: .95 }, Bangkok: { th: .9 }, Istanbul: { tr: .9 },
  Shanghai: { zh: .7, wuu: .25 }, Jakarta: { id: .95 }, Lagos: { en: .5, pcm: .4 }, Cairo: { ar: .55, arz: .4 },
  'Buenos Aires': { es: .95 }, Rio: { pt: .95 }, Madrid: { es: .95 }, Lisbon: { pt: .9 }, Dubai: { ar: .6, en: .3 },
  Berlin: { de: .9 }, Moscow: { ru: .95 }, Toronto: { en: .8, fr: .1 }, 'New York': { en: .7, es: .2 },
  Auckland: { en: .9 }, Singapore: { en: .6, zh: .3 }, Dhaka: { 'bn-IN': .95 }, Karachi: { 'ur-IN': .8 },
  Hanoi: { vi: .95 }, Tehran: { fa: .9 }, 'Cape Town': { en: .5 }, Casablanca: { ar: .6, fr: .2 },
  'Delhi': { 'hi-IN': 0.85, 'pa-IN': 0.08 },
  'Mumbai (Maharashtra)': { 'mr-IN': 0.45, 'hi-IN': 0.4, 'gu-IN': 0.08 },
  'Bengaluru (Karnataka)': { 'kn-IN': 0.55, 'ta-IN': 0.12, 'te-IN': 0.1, 'hi-IN': 0.15 },
  'Chennai (Tamil Nadu)': { 'ta-IN': 0.88, 'te-IN': 0.05 },
  'Hyderabad (Telangana)': { 'te-IN': 0.65, 'hi-IN': 0.25 },
  'Andhra Pradesh': { 'te-IN': 0.9 },
  'Kolkata (West Bengal)': { 'bn-IN': 0.75, 'hi-IN': 0.18 },
  'Kerala': { 'ml-IN': 0.92 },
  'Gujarat': { 'gu-IN': 0.8, 'hi-IN': 0.14 },
  'Punjab': { 'pa-IN': 0.82, 'hi-IN': 0.14 },
  'Odisha': { 'od-IN': 0.85, 'hi-IN': 0.08 },
  'Goa': { 'mr-IN': 0.3, 'hi-IN': 0.4, 'kn-IN': 0.08 },
  'Rajasthan, Uttar Pradesh, Bihar or Madhya Pradesh': { 'hi-IN': 0.9 },
  'Somewhere else in India': { 'hi-IN': 0.5 },
}

/** City centres, to turn a GPS fix into one of the places above without any map service. */
export const SPOTS = [
  ['Delhi', 28.61, 77.21], ['Mumbai (Maharashtra)', 19.08, 72.88], ['Mumbai (Maharashtra)', 18.52, 73.86], ['Mumbai (Maharashtra)', 21.15, 79.09],
  ['Bengaluru (Karnataka)', 12.97, 77.59], ['Bengaluru (Karnataka)', 12.3, 76.64], ['Chennai (Tamil Nadu)', 13.08, 80.27], ['Chennai (Tamil Nadu)', 9.93, 78.12],
  ['Hyderabad (Telangana)', 17.39, 78.49], ['Andhra Pradesh', 16.51, 80.65], ['Andhra Pradesh', 17.69, 83.22], ['Kolkata (West Bengal)', 22.57, 88.36],
  ['Kerala', 9.93, 76.27], ['Kerala', 8.52, 76.94], ['Gujarat', 23.02, 72.57], ['Gujarat', 21.17, 72.83], ['Punjab', 31.63, 74.87], ['Punjab', 30.9, 75.86],
  ['Odisha', 20.3, 85.82], ['Goa', 15.49, 73.83],
  ['Rajasthan, Uttar Pradesh, Bihar or Madhya Pradesh', 26.91, 75.79], ['Rajasthan, Uttar Pradesh, Bihar or Madhya Pradesh', 26.85, 80.95],
  ['Rajasthan, Uttar Pradesh, Bihar or Madhya Pradesh', 25.59, 85.14], ['Rajasthan, Uttar Pradesh, Bihar or Madhya Pradesh', 23.26, 77.41],
].map(([place, lat, lon]) => ({ place: place as string, lat: lat as number, lon: lon as number }))

export const NATIVE_NAMES: Record<Lang, string> = {
  ceb:'Bisaya', hil:'Ilonggo', ilo:'Ilokano', it:'Italiano', nl:'Nederlands', sv:'Svenska', pl:'Polski', uk:'Українська', el:'Ελληνικά', ms:'Bahasa Melayu', he:'עברית', fi:'Suomi',
  'hi-IN': 'हिन्दी', 'bn-IN': 'বাংলা', 'ta-IN': 'தமிழ்', 'te-IN': 'తెలుగు', 'mr-IN': 'मराठी',
  'gu-IN': 'ગુજરાતી', 'kn-IN': 'ಕನ್ನಡ', 'ml-IN': 'മലയാളം', 'pa-IN': 'ਪੰਜਾਬੀ', 'od-IN': 'ଓଡ଼ିଆ',
  en: 'English', zh: '中文', es: 'Español', ar: 'العربية', fr: 'Français', pt: 'Português', id: 'Bahasa Indonesia', 'ur-IN': 'اردو',
  ru: 'Русский', de: 'Deutsch', ja: '日本語', pcm: 'Naijá', arz: 'مصرى', vi: 'Tiếng Việt', sw: 'Kiswahili', ha: 'Hausa', tr: 'Türkçe',
  pnb: 'پنجابی', tl: 'Tagalog', yue: '廣東話', wuu: '吴语', fa: 'فارسی', ko: '한국어', am: 'አማርኛ', th: 'ไทย',
  'as-IN': 'অসমীয়া', 'mai-IN': 'मैथिली', bho: 'भोजपुरी', raj: 'राजस्थानी', 'ks-IN': 'کٲشُر', 'kok-IN': 'कोंकणी',
}

/** Languages a person may already know. Filipino and Philippine languages first. */
export const KNOWN: string[] = ['Filipino', 'English', 'Hiligaynon (Ilonggo)', 'Cebuano (Bisaya)', 'Ilocano (Ilokano)', 'Punjabi',
  ...Object.values(LANGUAGES).filter(l => !['English', 'Tagalog', 'Hiligaynon', 'Cebuano', 'Ilocano', 'Punjabi'].includes(l))]
/** So a search for 中文 or Español finds the English name. */
export const NATIVE_OF: Record<string, string> = Object.fromEntries((Object.keys(LANGUAGES) as Lang[]).map(l => [LANGUAGES[l], NATIVE_NAMES[l]]))
