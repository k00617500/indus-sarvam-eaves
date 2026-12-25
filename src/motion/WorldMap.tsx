import { View } from 'react-native'
import { useIsDark } from '../design/theme'
import { LAND } from '../content/land'
import { CITIES, flat, MANILA } from './geo'

/** Phone version: the dots and the places, without moving light. */
export function WorldMap({ width }: { width: number }) {
  const height = width * 0.42
  const night = useIsDark()
  const dot = (lon: number, lat: number, size: number, color: string, key: string) => {
    const p = flat(lon, lat)
    return <View key={key} style={{ position: 'absolute', left: p.x * width - size / 2, top: p.y * height - size / 2, width: size, height: size, borderRadius: size, backgroundColor: color }} />
  }
  const dots = []
  for (let i = 0; i < LAND.length; i += 4) dots.push(dot(LAND[i]!, LAND[i + 1]!, 2, '#7A7E88', `l${i}`))
  return <View accessible accessibilityLabel="A dotted world map marking Manila and five Indian cities" style={{ width, height, overflow: 'hidden' }}>
    {dots}
    {CITIES.map(([name, lon, lat]) => dot(lon, lat, 6, '#FF9A4D', name))}
    {dot(...MANILA, 8, night ? '#FFFFFF' : '#121211', 'mnl')}
  </View>
}
