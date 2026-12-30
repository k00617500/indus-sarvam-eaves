/** Every built-in episode for the server. Vercel finds only fixed imports, while the app loads one language at a time through src/content/episodeText.ts. */
import xam from '../src/content/episodeLines/am'
import xar from '../src/content/episodeLines/ar'
import xarz from '../src/content/episodeLines/arz'
import xasIN from '../src/content/episodeLines/as-IN'
import xbho from '../src/content/episodeLines/bho'
import xbnIN from '../src/content/episodeLines/bn-IN'
import xceb from '../src/content/episodeLines/ceb'
import xde from '../src/content/episodeLines/de'
import xel from '../src/content/episodeLines/el'
import xen from '../src/content/episodeLines/en'
import xes from '../src/content/episodeLines/es'
import xfa from '../src/content/episodeLines/fa'
import xfi from '../src/content/episodeLines/fi'
import xfr from '../src/content/episodeLines/fr'
import xguIN from '../src/content/episodeLines/gu-IN'
import xha from '../src/content/episodeLines/ha'
import xhe from '../src/content/episodeLines/he'
import xhiIN from '../src/content/episodeLines/hi-IN'
import xhil from '../src/content/episodeLines/hil'
import xid from '../src/content/episodeLines/id'
import xilo from '../src/content/episodeLines/ilo'
import xit from '../src/content/episodeLines/it'
import xja from '../src/content/episodeLines/ja'
import xknIN from '../src/content/episodeLines/kn-IN'
import xko from '../src/content/episodeLines/ko'
import xkokIN from '../src/content/episodeLines/kok-IN'
import xksIN from '../src/content/episodeLines/ks-IN'
import xmaiIN from '../src/content/episodeLines/mai-IN'
import xmlIN from '../src/content/episodeLines/ml-IN'
import xmrIN from '../src/content/episodeLines/mr-IN'
import xms from '../src/content/episodeLines/ms'
import xnl from '../src/content/episodeLines/nl'
import xodIN from '../src/content/episodeLines/od-IN'
import xpaIN from '../src/content/episodeLines/pa-IN'
import xpcm from '../src/content/episodeLines/pcm'
import xpl from '../src/content/episodeLines/pl'
import xpnb from '../src/content/episodeLines/pnb'
import xpt from '../src/content/episodeLines/pt'
import xraj from '../src/content/episodeLines/raj'
import xru from '../src/content/episodeLines/ru'
import xsv from '../src/content/episodeLines/sv'
import xsw from '../src/content/episodeLines/sw'
import xtaIN from '../src/content/episodeLines/ta-IN'
import xteIN from '../src/content/episodeLines/te-IN'
import xth from '../src/content/episodeLines/th'
import xtl from '../src/content/episodeLines/tl'
import xtr from '../src/content/episodeLines/tr'
import xuk from '../src/content/episodeLines/uk'
import xurIN from '../src/content/episodeLines/ur-IN'
import xvi from '../src/content/episodeLines/vi'
import xwuu from '../src/content/episodeLines/wuu'
import xyue from '../src/content/episodeLines/yue'
import xzh from '../src/content/episodeLines/zh'

export const LINES: Record<string, readonly (readonly string[])[]> = {
  'am': xam,
  'ar': xar,
  'arz': xarz,
  'as-IN': xasIN,
  'bho': xbho,
  'bn-IN': xbnIN,
  'ceb': xceb,
  'de': xde,
  'el': xel,
  'en': xen,
  'es': xes,
  'fa': xfa,
  'fi': xfi,
  'fr': xfr,
  'gu-IN': xguIN,
  'ha': xha,
  'he': xhe,
  'hi-IN': xhiIN,
  'hil': xhil,
  'id': xid,
  'ilo': xilo,
  'it': xit,
  'ja': xja,
  'kn-IN': xknIN,
  'ko': xko,
  'kok-IN': xkokIN,
  'ks-IN': xksIN,
  'mai-IN': xmaiIN,
  'ml-IN': xmlIN,
  'mr-IN': xmrIN,
  'ms': xms,
  'nl': xnl,
  'od-IN': xodIN,
  'pa-IN': xpaIN,
  'pcm': xpcm,
  'pl': xpl,
  'pnb': xpnb,
  'pt': xpt,
  'raj': xraj,
  'ru': xru,
  'sv': xsv,
  'sw': xsw,
  'ta-IN': xtaIN,
  'te-IN': xteIN,
  'th': xth,
  'tl': xtl,
  'tr': xtr,
  'uk': xuk,
  'ur-IN': xurIN,
  'vi': xvi,
  'wuu': xwuu,
  'yue': xyue,
  'zh': xzh,
}
