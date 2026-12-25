import { LANGUAGES } from './places'

/**
 * The Indian languages Sarvam hears and translates beyond the ten that eaves teaches.
 * Text translation for these uses sarvam-translate:v1. eaves has no voice or lessons for them.
 */

export const EXTRA = {
  'as-IN': 'Assamese', 'ur-IN': 'Urdu', 'ne-IN': 'Nepali', 'kok-IN': 'Konkani', 'ks-IN': 'Kashmiri', 'sd-IN': 'Sindhi', 'sa-IN': 'Sanskrit',
  'sat-IN': 'Santali', 'mni-IN': 'Manipuri', 'brx-IN': 'Bodo', 'mai-IN': 'Maithili', 'doi-IN': 'Dogri',
} as const
export const isExtra = (code: string): code is keyof typeof EXTRA => Object.hasOwn(EXTRA, code)

/** More of the world. eaves can hear, translate and read these aloud through Gemini. It has no lessons for them. */
export const MORE: Record<string, string> = {
  af: 'Afrikaans', sq: 'Albanian', hy: 'Armenian', az: 'Azerbaijani', eu: 'Basque', be: 'Belarusian', bs: 'Bosnian', bg: 'Bulgarian', my: 'Burmese', ca: 'Catalan', hr: 'Croatian', cs: 'Czech',
  da: 'Danish', et: 'Estonian', gl: 'Galician', ka: 'Georgian', ht: 'Haitian Creole', hu: 'Hungarian', is: 'Icelandic', ig: 'Igbo', ga: 'Irish', jv: 'Javanese', kk: 'Kazakh', km: 'Khmer', ku: 'Kurdish',
  ky: 'Kyrgyz', lo: 'Lao', lv: 'Latvian', lt: 'Lithuanian', lb: 'Luxembourgish', mk: 'Macedonian', mg: 'Malagasy', mt: 'Maltese', mi: 'Maori', mn: 'Mongolian', no: 'Norwegian', ps: 'Pashto', ro: 'Romanian',
  sr: 'Serbian', si: 'Sinhala', sk: 'Slovak', sl: 'Slovenian', so: 'Somali', su: 'Sundanese', tg: 'Tajik', tt: 'Tatar', uz: 'Uzbek', cy: 'Welsh', xh: 'Xhosa', yi: 'Yiddish', yo: 'Yoruba', zu: 'Zulu',
  pam: 'Kapampangan', pag: 'Pangasinan', war: 'Waray', bcl: 'Bikol',
}
/** A readable name for any language code a service returns. */
export const nameOf = (code: string): string | null =>
  code === 'en-IN' ? 'English' : Object.hasOwn(LANGUAGES, code) ? LANGUAGES[code as keyof typeof LANGUAGES] : isExtra(code) ? EXTRA[code] : MORE[code] ?? null
