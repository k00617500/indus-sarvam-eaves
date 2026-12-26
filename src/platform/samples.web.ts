/** Each sign is drawn when it is tapped: a wall, a board and its words. */
export async function drawSample(id: string) {
  await document.fonts?.ready
  const c = document.createElement('canvas'), w = c.width = 1200, h = c.height = 900, g = c.getContext('2d')!
  const wall = (a: string, b: string) => { const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, w, h) }
  const board = (x: number, y: number, bw: number, bh: number, fill: string, edge: string) => { g.save(); g.shadowColor = '#000A'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, bw, bh, 22); g.fill(); g.restore(); g.lineWidth = 10; g.strokeStyle = edge; g.beginPath(); g.roundRect(x + 16, y + 16, bw - 32, bh - 32, 12); g.stroke() }
  const line = (text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', weight = 700) => { g.font = `${weight} ${size}px "Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", Arial, sans-serif`; g.fillStyle = color; g.textAlign = align; g.fillText(text, x, y) }
  if (id === 'station') {
    wall('#7C95A8', '#3E4B57'); g.fillStyle = '#2B2F34'; g.fillRect(250, 560, 34, 340); g.fillRect(916, 560, 34, 340)
    board(90, 150, 1020, 460, '#F6C915', '#16181B'); line('रेलवे स्टेशन', 600, 330, 120, '#16181B'); line('कृपया लाइन में खड़े रहें', 600, 500, 76, '#16181B')
  } else if (id === 'jeep') {
    wall('#B8A58B', '#6B5B49'); g.fillStyle = '#4A3F33'; for (let y = 60; y < h; y += 120) g.fillRect(0, y, w, 4)
    board(150, 130, 900, 600, '#FFFFFF', '#C4202B'); line('BAWAL PUMARADA', 600, 330, 88, '#C4202B'); line('DITO', 600, 440, 88, '#C4202B'); line('Dumaan po sa kabilang kalsada', 600, 600, 50, '#1C1C1C')
  } else {
    wall('#5B3A2C', '#2B1A13'); board(200, 60, 800, 780, '#20302A', '#C9A66B'); line('Menú del día', 600, 200, 84, '#F4EBDD')
    ;['Sopa de verduras   4 €', 'Pollo asado con arroz   9 €', 'Ensalada de la casa   5 €', 'Café con leche   2 €'].forEach((t, i) => line(t, 600, 340 + i * 110, 52, '#F4EBDD', 'center', 500))
  }
  return { uri: c.toDataURL('image/jpeg', .92), width: w, height: h }
}
