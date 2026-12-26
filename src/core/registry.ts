import { PACK_LANGS } from '../content/phrases'
import { EXTRA, MORE, nameOf } from './languages'
import { HEARD, WORLD } from './world'
import { isSigned } from './adopt'
import { LANGUAGES, NATIVE_NAMES, isLang } from './places'
import { heardBySarvam } from './identify'
import { canTranslate, canVoice } from './support'

/** Everything eaves knows about one language. Pickers and pages ask here, so nothing claims support it lacks. */
export interface Entry {
  code: string; name: string; native: string; iso1?: string; iso3: string; locales: string[]
  /** Which service does each job. */
  hear: string; translate: string; speak: string
  /** Built-in phrases that work with no network. */
  phrases: boolean
}
const ISO3 = Object.fromEntries(`hi hin,bn ben,ta tam,te tel,mr mar,gu guj,kn kan,ml mal,pa pan,od ori,en eng,zh cmn,es spa,ar arb,fr fra,pt por,id ind,ur urd,ru rus,de deu,ja jpn,vi vie,sw swh,ha hau,tr tur,tl fil,fa pes,ko kor,am amh,th tha,as asm,ks kas,it ita,nl nld,sv swe,pl pol,uk ukr,el ell,ms zsm,he heb,fi fin,ne nep,sd snd,sa san,af afr,sq sqi,hy hye,az aze,eu eus,be bel,bs bos,bg bul,my mya,ca cat,hr hrv,cs ces,da dan,et est,gl glg,ka kat,ht hat,hu hun,is isl,ig ibo,ga gle,jv jav,kk kaz,km khm,ku kur,ky kir,lo lao,lv lav,lt lit,lb ltz,mk mkd,mg mlg,mt mlt,mi mri,mn mon,no nor,ps pus,ro ron,sr srp,si sin,sk slk,sl slv,so som,su sun,tg tgk,tt tat,uz uzb,cy cym,xh xho,yi yid,yo yor,zu zul`.split(',').map(p => p.split(' ') as [string, string]))
const LOCALES: Record<string, string[]> = { tl: ['fil-PH'], ceb: ['ceb-PH'], ilo: ['ilo-PH'], hil: ['hil-PH'], en: ['en-US', 'en-GB', 'en-IN', 'en-PH', 'en-AU'], es: ['es-ES', 'es-MX', 'es-AR'], pt: ['pt-BR', 'pt-PT'], fr: ['fr-FR', 'fr-CA'], zh: ['zh-CN', 'zh-TW', 'zh-SG'], yue: ['yue-HK'], ar: ['ar-SA', 'ar-AE'], arz: ['ar-EG'], de: ['de-DE', 'de-AT', 'de-CH'], ms: ['ms-MY'], id: ['id-ID'], ja: ['ja-JP'], ko: ['ko-KR'], vi: ['vi-VN'], th: ['th-TH'], ru: ['ru-RU'], uk: ['uk-UA'], it: ['it-IT'], nl: ['nl-NL', 'nl-BE'], sw: ['sw-KE', 'sw-TZ'] }

function build(code: string): Entry {
  const short = code.split('-')[0]!
  return {
    code, name: nameOf(code)!, native: isLang(code) ? NATIVE_NAMES[code] : nameOf(code)!, iso1: short.length === 2 ? (short === 'od' ? 'or' : short) : undefined,
    iso3: short.length === 3 ? short : ISO3[short] ?? short, locales: LOCALES[code] ?? [code],
    hear: heardBySarvam(code) ? 'Saaras' : 'Saaras and Gemini', translate: canTranslate(code) ? 'Mayura' : 'Gemini', speak: canVoice(code) ? 'Bulbul' : 'an online voice',
    phrases: PACK_LANGS.includes(code as never),
  }
}
const FROM3 = Object.fromEntries(Object.entries(ISO3).map(([short, three]) => [three, short]))
/** The code eaves uses for a language of the world directory. */
export const codeFor = (iso: string) => { const c = HEARD[iso]; if (c) return c === 'en-IN' ? 'en' : c; const s = FROM3[iso]; return s && nameOf(s) ? s : nameOf(iso + '-IN') ? iso + '-IN' : iso }
export const REGISTRY: Entry[] = [...Object.keys(LANGUAGES), ...Object.keys(EXTRA).filter(c => !Object.hasOwn(LANGUAGES, c)), ...Object.keys(MORE)].map(build).sort((a, b) => a.name.localeCompare(b.name))
const COMMON = ['tl', 'en', 'ceb', 'ilo', 'hil', 'es', 'zh', 'hi-IN', 'ja', 'ko', 'fr', 'ar', 'pt', 'id', 'vi', 'de', 'ta-IN', 'bn-IN']
/** Search by English name, own name, code or place. With no words it starts with widely used languages. */
export function findLanguages(query: string): Entry[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...COMMON.map(c => REGISTRY.find(e => e.code === c)!), ...REGISTRY.filter(e => !COMMON.includes(e.code))]
  const other: Record<string, string> = { tl: 'filipino pilipino', hil: 'ilonggo', ceb: 'bisaya', ilo: 'ilokano', zh: 'chinese putonghua', fa: 'farsi' }
  const known = REGISTRY.filter(e => [e.name, e.native, e.code, e.iso3, ...e.locales, other[e.code] ?? ''].some(t => t.toLowerCase().includes(q)))
  // Then the rest of the world, closest names first.
  const near = (n: string) => (n === q ? 0 : n.startsWith(q) ? 1 : 2)
  const rest = WORLD.filter(l => (l.iso === q || l.name.toLowerCase().includes(q)) && codeFor(l.iso) === l.iso && !isSigned(l.name) && !REGISTRY.some(e => e.code === l.iso))
    .sort((a, b) => near(a.name.toLowerCase()) - near(b.name.toLowerCase())).slice(0, 40).map(l => build(l.iso))
  return [...known, ...rest]
}
