/** Languages Sarvam can hear, translate (Mayura) and speak (Bulbul). */
export const LANGUAGES = {
  'hi-IN': 'Hindi', 'bn-IN': 'Bengali', 'ta-IN': 'Tamil', 'te-IN': 'Telugu', 'mr-IN': 'Marathi',
  'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam', 'pa-IN': 'Punjabi', 'od-IN': 'Odia',
} as const
export type Lang = keyof typeof LANGUAGES
export const isLang = (code: string): code is Lang => Object.hasOwn(LANGUAGES, code)

/**
 * Rough starting guesses of what you hear in public in each place. These are
 * hand-set priors, not census figures; what the microphone hears soon outweighs them.
 */
export const PLACES: Record<string, Partial<Record<Lang, number>>> = {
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

/** Languages a person may already know. Endonyms so each is recognisable to its speakers. */
export const KNOWN = ['Filipino', 'English', 'Hiligaynon (Ilonggo)', 'Cebuano (Bisaya)', 'Ilocano (Ilokano)', 'Español', '中文', '日本語', '한국어', 'العربية', 'Français', 'Deutsch', 'Português', 'Русский', 'Bahasa Indonesia', 'ไทย', 'Tiếng Việt', 'हिन्दी', 'বাংলা', 'தமிழ்', 'తెలుగు', 'मराठी', 'ગુજરાતી', 'ಕನ್ನಡ', 'മലയാളം', 'ਪੰਜਾਬੀ', 'ଓଡ଼ିଆ', 'اردو'] as const
export const NATIVE_NAMES: Record<Lang, string> = {
  'hi-IN': 'हिन्दी', 'bn-IN': 'বাংলা', 'ta-IN': 'தமிழ்', 'te-IN': 'తెలుగు', 'mr-IN': 'मराठी',
  'gu-IN': 'ગુજરાતી', 'kn-IN': 'ಕನ್ನಡ', 'ml-IN': 'മലയാളം', 'pa-IN': 'ਪੰਜਾਬੀ', 'od-IN': 'ଓଡ଼ିଆ',
}
