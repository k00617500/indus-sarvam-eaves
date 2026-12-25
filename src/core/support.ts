import { isExtra } from './languages'
import { isIndian } from './places'

/** Can Sarvam translate to and from it? */
export const canTranslate = (code: string) => code === 'en' || isIndian(code) || isExtra(code)
/** Does Sarvam have a voice and a speech check for it? */
export const canVoice = (code: string) => code === 'en' || code === 'en-IN' || isIndian(code)
/** The code Sarvam expects. */
export const sarvamCode = (code: string) => (code === 'en' ? 'en-IN' : code)
