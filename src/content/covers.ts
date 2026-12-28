import type { Icon } from '../design/Glyph'

/** Each episode has a recognisable scene symbol; the destination supplies the artwork behind it. */
export const episodeIcons: Icon[] = ['message-circle','navigation','map-pin','coffee','heart','map','dollar-sign','home','users','briefcase','shopping-bag','cloud-rain','book-open','coffee','clock','gift','phone','briefcase','image','calendar','smile','refresh-cw','help-circle','message-square','thumbs-up','heart','calendar','eye','sunset']
export const episodeColors = ['#126d61','#9b3644','#385b91','#a95d28','#8a4d80','#2a6d83','#946b20','#65509b','#2f7964','#b04838','#7d4d25','#325885','#7d5836','#99504c','#5b5d97','#a04e70','#367c74','#3b6492','#8a5b35','#85537c','#af6939','#36766b','#536a9e','#825d8a','#477966','#985450','#6b608f','#326b85','#b36a3c']

/** Artwork panels for the destination's language. Languages without a regional panel use the world cover. */
export function coverSheet(lang: string) {
  const language = lang.toLowerCase().split('-')[0]!
  return ['zh','yue','es','fr','pt','ar','ko'].includes(language) ? 1 : 0
}
export function coverTile(lang: string) {
  const language = lang.toLowerCase()
  const short = language.split('-')[0]!
  const regional: Record<string, number> = {zh:0,yue:0,es:1,fr:2,pt:3,ar:4,ko:5}
  if (short in regional) return regional[short]!
  if (short === 'it') return 0
  if (['tl', 'fil', 'ceb', 'hil', 'ilo'].includes(short)) return 1
  if (short === 'en') return 2
  if (language.endsWith('-in')) return 3
  if (short === 'ja') return 4
  return 5
}
