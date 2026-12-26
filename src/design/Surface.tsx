import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

// Lit edge, the colour it passes through, the deep centre, and the light along the bottom.
const colors = {
  blue: ['#38A3A5', '#22577A', '#0C202D', '#124170'],
  violet: ['#66C299', '#26667F', '#0D232B', '#22577A'],
  rose: ['#80ED99', '#38A3A5', '#102820', '#26667F'],
  aqua: ['#57CC99', '#26667F', '#0C2227', '#38A3A5'],
  soft: ['#22577A', '#1F3745', '#112129', '#12303A'],
  base: ['#454754', '#183640', '#0B151B', '#10242C'],
} as const
export type Tone = keyof typeof colors

/** Light from inside the edge of a card, following its corners. It never falls outside the card. */
export function Surface({ tone = 'base' }: { tone?: Tone }) {
  const [edge, through, centre, foot] = colors[tone]
  // Small cards get a smaller glow, so the centre always stays calm behind the words.
  const [size, setSize] = useState(200)
  const quiet = tone === 'base' || tone === 'soft'
  const b = Math.min(76, size * (quiet ? .12 : .25))
  return <View pointerEvents="none" aria-hidden onLayout={e => setSize(Math.min(e.nativeEvent.layout.height, e.nativeEvent.layout.width))}
    style={[StyleSheet.absoluteFill, { borderRadius: 16, backgroundColor: centre, boxShadow: [
      { inset: true, offsetX: 0, offsetY: 0, blurRadius: b * .3, spreadDistance: 0, color: edge + (quiet ? '16' : '42') },
      { inset: true, offsetX: 0, offsetY: b * .34, blurRadius: b * .8, spreadDistance: 0, color: edge + (quiet ? '18' : '36') },
      { inset: true, offsetX: 0, offsetY: -b * .16, blurRadius: b * .7, spreadDistance: 0, color: foot + (quiet ? '14' : '2A') },
      { inset: true, offsetX: 0, offsetY: b * .3, blurRadius: b * 1.7, spreadDistance: b * .1, color: through + (quiet ? '28' : '6A') },
    ] }]} />
}
