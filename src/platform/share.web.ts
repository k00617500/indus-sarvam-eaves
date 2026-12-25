export interface CardFacts { title: string; lines: string[] }
export const canSaveImage = true

/** Only the numbers passed in go on the picture. No words you heard, no place, no name unless you typed it into the title. */
export async function drawCard({ title, lines }: CardFacts): Promise<string> {
  await document.fonts?.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1080; canvas.height = 1350
  const g = canvas.getContext('2d')!
  g.fillStyle = '#08080B'; g.fillRect(0, 0, 1080, 1350)
  const glow = g.createRadialGradient(540, 675, 200, 540, 675, 860)
  glow.addColorStop(0, '#0B0B2A'); glow.addColorStop(1, '#5563E8')
  g.fillStyle = glow; g.fillRect(40, 40, 1000, 1270)
  g.fillStyle = '#D9EC5B'
  ;[60, 110, 170, 85].forEach((h, i) => g.fillRect(90 + i * 40, 200 - h / 2, 22, h))
  g.fillStyle = '#FFFFFF'; g.font = '600 64px Urbanist_600SemiBold, sans-serif'; g.fillText('eaves.', 280, 222)
  let y = 470
  g.font = '600 80px Urbanist_600SemiBold, sans-serif'
  let line = ''
  for (const word of title.split(' ')) {
    if (g.measureText(`${line} ${word}`).width > 880 && line) { g.fillText(line, 90, y); y += 100; line = word } else line = `${line} ${word}`.trim()
  }
  g.fillText(line, 90, y)
  g.font = '44px Urbanist_500Medium, sans-serif'; g.fillStyle = '#C9C6E6'
  lines.forEach((l, i) => g.fillText(l, 90, y + 140 + i * 80))
  g.fillStyle = '#FFFFFF'; g.font = '36px Urbanist_500Medium, sans-serif'
  g.fillText('Hear it. Understand it. Speak it.', 90, 1240)
  return canvas.toDataURL('image/png')
}
export async function saveImage(url: string) {
  const a = document.createElement('a')
  a.href = url; a.download = 'eaves-progress.png'; a.click()
}
export async function shareCard(f: CardFacts, url: string) {
  const bytes = Uint8Array.from(atob(url.split(',')[1]!), ch => ch.charCodeAt(0))
  const file = new File([bytes], 'eaves-progress.png', { type: 'image/png' })
  const text = [f.title, ...f.lines].join('\n')
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text })
  else await saveImage(url)
}
export const copyText = (text: string) => navigator.clipboard.writeText(text)
export async function saveFile(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click()
  URL.revokeObjectURL(a.href)
}
