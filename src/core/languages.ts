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

/** A readable name for any language code Sarvam returns. */
export const nameOf = (code: string): string | null =>
  code === 'en-IN' ? 'English' : Object.hasOwn(LANGUAGES, code) ? LANGUAGES[code as keyof typeof LANGUAGES] : isExtra(code) ? EXTRA[code] : null
