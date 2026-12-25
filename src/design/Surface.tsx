import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useIsDark } from './theme'

// Lit edge, the colour it passes through, the deep centre, and the light along the bottom. Night, then day.
const colors = {
  blue: [['#7FA2FF', '#1B34E8', '#050630', '#4E8BFF'], ['#86A8FF', '#BFD0FF', '#F1F5FF', '#9CC4FF']],
  violet: [['#D3A6FF', '#6A2BDB', '#170730', '#8F6BFF'], ['#C695FF', '#E2CBFF', '#FAF4FF', '#B9A6FF']],
  rose: [['#FF7DBE', '#8A2A9E', '#26071F', '#F0559A'], ['#FF93C4', '#FFC9E2', '#FFF4F9', '#F5A6DC']],
  aqua: [['#6FF0DA', '#0E7F92', '#02212B', '#2FD6C0'], ['#74DCC8', '#B9F0E4', '#F0FCF9', '#92DDF0']],
  soft: [['#6E6790', '#322D4D', '#0E0C16', '#4C4670'], ['#D5C9FF', '#E9E2FF', '#FBF9FF', '#DCD2FF']],
  base: [['#454754', '#22232C', '#0B0B10', '#33343F'], ['#DDE2F2', '#EEF1FA', '#FFFFFF', '#E4E8F5']],
} as const
export type Tone = keyof typeof colors

/** Light from inside the edge of a card, following its corners. It never falls outside the card. */
export function Surface({ tone = 'base' }: { tone?: Tone }) {
  const [edge, through, centre, foot] = colors[tone][useIsDark() ? 0 : 1]
  // Small cards get a smaller glow, so the centre always stays calm behind the words.
  const [size, setSize] = useState(200)
  const quiet = tone === 'base' || tone === 'soft'
  const b = Math.min(76, size * (quiet ? .16 : .34))
  return <View pointerEvents="none" aria-hidden onLayout={e => setSize(Math.min(e.nativeEvent.layout.height, e.nativeEvent.layout.width))}
    style={[StyleSheet.absoluteFill, { borderRadius: 30, backgroundColor: centre, boxShadow: [
      { inset: true, offsetX: 0, offsetY: 0, blurRadius: b * .3, spreadDistance: 0, color: edge + (quiet ? '99' : 'E6') },
      { inset: true, offsetX: 0, offsetY: b * .34, blurRadius: b * .8, spreadDistance: 0, color: edge + (quiet ? '40' : '99') },
      { inset: true, offsetX: 0, offsetY: -b * .16, blurRadius: b * .7, spreadDistance: 0, color: foot + (quiet ? '33' : '80') },
      { inset: true, offsetX: 0, offsetY: b * .3, blurRadius: b * 1.7, spreadDistance: b * .1, color: through + (quiet ? '99' : 'F2') },
    ] }]} />
}
