import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useIsDark } from '../design/theme'
import { LAND } from '../content/land'
import { project } from './geo'
import { useReducedMotion } from './useReducedMotion'

/** Phone version: fewer dots, drawn with plain views, turning in small steps. */
export function Globe({ size }: { size: number }) {
  const reduced = useReducedMotion()
  const night = useIsDark()
  const [turn, setTurn] = useState(-95)
  useEffect(() => {
    if (reduced) return
    const t = setInterval(() => setTurn(v => v + 1.2), 120)
    return () => clearInterval(t)
  }, [reduced])
  const c = size / 2, r = size * 0.42
  const dots = []
  for (let i = 0; i < LAND.length; i += 6) {
    const p = project(LAND[i]!, LAND[i + 1]!, turn, r * 0.94)
    if (p.z > 0.05) dots.push(<View key={i} style={{ position: 'absolute', left: c + p.x, top: c + p.y, width: 2.5, height: 2.5, borderRadius: 2, backgroundColor: night ? '#F2F2EF' : '#121211', opacity: 0.2 + p.z * 0.75 }} />)
  }
  return <View accessible={false} style={{ width: size, height: size }}>
    <View style={{ position: 'absolute', left: c - r, top: c - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: night ? '#0C0C0B' : '#F6F6F4', borderWidth: 1, borderColor: '#E8650F' }} />
    {dots}
  </View>
}
