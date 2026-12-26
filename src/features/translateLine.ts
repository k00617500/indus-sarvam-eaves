import { sarvamCode } from '../core/support'
import { identify, sameCode } from '../core/identify'
import { identifyOnline, translate } from '../providers/sarvam'

/** One chat line into English. The language is found on the device first, and online only when that is not clear. */
export async function translateLine(text: string) {
  const near = (await identify(text))[0]
  const code = near && near.share > .6 ? near.code : sameCode(await identifyOnline(text).catch(() => '')) || near?.code || ''
  if (code === 'en') return 'This is already English.'
  if (!code) throw new Error('The language is not clear. Try a longer sentence.')
  return translate(text, sarvamCode(code), 'en-IN')
}
