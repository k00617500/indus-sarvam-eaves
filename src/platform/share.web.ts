import qrcode from 'qrcode-generator'
import { LAND } from '../content/land'
import mark from '../design/mark.json'
import { flat } from '../motion/geo'
export interface CardFacts { title: string; stats: [string, string][]; streak: number; week: boolean[]; avatar?: string }
export const canSaveImage = true
export const APP_URL = 'https://eaves-main.vercel.app/'
export const cardText = (f: CardFacts) => `${f.title}. ${f.stats.map(s => s.join(' ')).join(', ')}${f.streak > 1 ? `, ${f.streak} days in a row` : ''}. ${APP_URL}`

const FLAME = 'M12 1.5C12.6 5.2 15 6.9 16.9 9.1C18.6 11 19.6 13 19.6 15.3C19.6 19.7 16.2 23 12 23C7.8 23 4.4 19.8 4.4 15.4C4.4 12.6 5.7 10.4 7.3 8.7C7.6 10.3 8.2 11.3 9.2 11.9C8.8 7.9 10 4.2 12 1.5Z'
const HEART = 'M12.2 12.2C12.6 14 15.4 15.1 15.4 18C15.4 20.1 13.9 21.6 12 21.6C10.1 21.6 8.6 20.2 8.6 18.2C8.6 15.7 11.2 14.8 12.2 12.2Z'
const load = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new window.Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src })

/** An Instagram Story, 1080 by 1920. Only what is passed in goes on it: no words you heard and no place. */
export async function drawCard({ title, stats, streak, week, avatar }: CardFacts): Promise<string> {
  await document.fonts?.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1080; canvas.height = 1920
  const g = canvas.getContext('2d')!
  const serif = (px: number) => `500 ${px}px Newsreader_500Medium, serif`, sans = (px: number) => `500 ${px}px Urbanist_500Medium, sans-serif`
  const fit = (text: string, x: number, y: number, max: number) => g.fillText(text, x, y, max)
  g.fillStyle = '#0B0B0C'; g.fillRect(0, 0, 1080, 1920)
  for (const [x, y, r, color] of [[120, 300, 700, '#2E3A8C'], [1000, 900, 650, '#1F6F63'], [300, 1750, 600, '#5B3A8C']] as const) {
    const glow = g.createRadialGradient(x, y, 0, x, y, r); glow.addColorStop(0, color + '99'); glow.addColorStop(1, color + '00'); g.fillStyle = glow; g.fillRect(0, 0, 1080, 1920)
  }
  // The name of the app, kept inside the part of a story that is never covered.
  g.save(); g.translate(72, 108); g.scale(1.4, 1.4); g.fillStyle = '#DFFA56'; g.fill(new Path2D(mark.path), 'evenodd'); g.restore()
  g.fillStyle = '#FFFFFF'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = serif(58); fit('eaves.', 215, 180, 400)
  g.textAlign = 'center'
  // Their photo, or their animal.
  const face = avatar ? await load(avatar) : null
  g.save(); g.beginPath(); g.arc(540, 380, 150, 0, Math.PI * 2); g.fillStyle = '#1B2C6B'; g.fill(); g.clip()
  if (face) g.drawImage(face, 390, 230, 300, 300)
  g.restore()
  const ring = g.createLinearGradient(390, 230, 690, 530); ring.addColorStop(0, '#DFFA56'); ring.addColorStop(1, '#57CC99')
  g.strokeStyle = ring; g.lineWidth = 10; g.beginPath(); g.arc(540, 380, 160, 0, Math.PI * 2); g.stroke()
  // The headline, on two lines at most.
  g.fillStyle = '#FFFFFF'; g.font = serif(76)
  const rows = ['']
  for (const word of title.split(' ')) { const next = `${rows.at(-1)} ${word}`.trim(); if (g.measureText(next).width > 920 && rows.at(-1) && rows.length < 2) rows.push(word); else rows[rows.length - 1] = next }
  rows.forEach((r, i) => fit(r, 540, 660 + i * 86, 940))
  // The streak, drawn.
  const flame = (x: number, y: number, size: number, lit: boolean) => {
    g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24)
    const fire = g.createLinearGradient(0, 24, 0, 0); fire.addColorStop(0, '#FF4D6D'); fire.addColorStop(.55, '#FF8A3D'); fire.addColorStop(1, '#FFD166')
    g.fillStyle = lit ? fire : '#2A2C38'; g.fill(new Path2D(FLAME)); g.fillStyle = lit ? '#FFF1B8' : '#383B4A'; g.fill(new Path2D(HEART)); g.restore()
  }
  g.fillStyle = '#FFFFFF10'; g.beginPath(); g.roundRect(70, 790, 940, 360, 40); g.fill()
  flame(300, 935, 220, streak > 0)
  g.textAlign = 'left'; g.fillStyle = '#FFFFFF'; g.font = serif(130); fit(String(streak), 470, 960, 480)
  g.font = sans(40); g.fillStyle = '#E4E3DD'; fit(streak === 1 ? 'day streak' : 'days in a row', 474, 1020, 480)
  g.textAlign = 'center'
  week.forEach((lit, i) => { const x = 210 + i * 110; flame(x, 1080, 62, lit); g.fillStyle = '#B9BBC9'; g.font = sans(24); fit('MTWTFSS'[i]!, x, 1134, 60) })
  stats.slice(0, 3).forEach(([n, label], i) => { const x = 225 + i * 315; g.fillStyle = '#DFFA56'; g.font = serif(82); fit(n, x, 1265, 290); g.fillStyle = '#E4E3DD'; g.font = sans(30); fit(label, x, 1310, 290) })
  // The pixel map from the front page.
  for (let i = 0; i < LAND.length; i += 2) { const p = flat(LAND[i]!, LAND[i + 1]!); g.fillStyle = '#C9CBDA'; g.fillRect(90 + p.x * 900, 1350 + p.y * 310, 5, 5) }
  // The code that opens Eaves.
  const code = qrcode(0, 'M'); code.addData(APP_URL); code.make()
  const cells = code.getModuleCount(), cell = Math.floor(200 / cells), side = cell * cells
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(90, 1680, side + 24, side + 24, 16); g.fill()
  g.fillStyle = '#0B0B0C'
  for (let r = 0; r < cells; r++) for (let c = 0; c < cells; c++) if (code.isDark(r, c)) g.fillRect(102 + c * cell, 1692 + r * cell, cell, cell)
  g.textAlign = 'left'; g.fillStyle = '#FFFFFF'; g.font = sans(40); fit('Scan to try Eaves', side + 160, 1750, 640)
  g.fillStyle = '#DFFA56'; g.font = sans(32); fit('eaves-main.vercel.app', side + 160, 1800, 640)
  g.fillStyle = '#B9BBC9'; g.font = sans(28); fit('Hear it. Understand it. Speak it.', side + 160, 1850, 640)
  return canvas.toDataURL('image/png')
}
export async function saveImage(url: string) {
  const a = document.createElement('a')
  a.href = url; a.download = 'eaves-story.png'; a.hidden=true; document.body.append(a); a.click(); a.remove()
}
/** Says what really happened, because sharing a picture is not offered everywhere. */
export async function shareCard(f: CardFacts, url: string): Promise<'shared' | 'closed' | 'saved'> {
  const bytes = Uint8Array.from(atob(url.split(',')[1]!), ch => ch.charCodeAt(0))
  const file = new File([bytes], 'eaves-story.png', { type: 'image/png' })
  try {
    if (navigator.share && (!navigator.canShare || navigator.canShare({files:[file]}))) {
      await navigator.share({ files:[file] })
      return 'shared'
    }
  } catch (e) { if ((e as Error).name === 'AbortError') return 'closed' }
  await saveImage(url)
  return 'saved'
}
export const copyText = (text: string) => navigator.clipboard.writeText(text)
export async function saveFile(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: name.endsWith('.csv') ? 'text/csv;charset=utf-8' : 'application/json' })); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
