import { View } from 'react-native'

const TONES = ['#FDE4C8', '#FBCB98', '#F8AE66', '#F3923C', '#E8650F']

/** Phones get a still band of squares. The web version shimmers and follows the pointer. */
export function Mosaic({ height = 220, radius = 32 }: { height?: number; radius?: number }) {
  return <View accessible={false} style={{ height, borderRadius: radius, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap', backgroundColor: TONES[1] }}>
    {Array.from({ length: 240 }, (_, i) => <View key={i} style={{ width: '5%', height: height / 8, backgroundColor: TONES[(i * 7 + (i >> 3)) % 5] }} />)}
  </View>
}
