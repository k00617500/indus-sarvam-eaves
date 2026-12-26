import { nameOf } from './languages'
import { isLang, LANGUAGES, NATIVE_NAMES, type Lang } from './places'

/** Lets any language of the world directory be learned like the built-in ones. Its lessons are made online and then kept on the device. */
export function adopt(code: string): code is Lang {
  if (isLang(code)) return true
  const name = code === 'en-IN' ? null : nameOf(code)
  if (!name || isSigned(name)) return false
  ;(LANGUAGES as Record<string, string>)[code] = name
  ;(NATIVE_NAMES as Record<string, string>)[code] = name
  return true
}
/** Sign languages have no spoken or written words, so they are practised with hands. */
export const isSigned = (name: string) => /\bsign(ed)?\b/i.test(name)
