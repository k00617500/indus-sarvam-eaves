import { useTheme } from '../design/theme'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { LAND } from '../content/land'
import { project } from './geo'
import { useReducedMotion } from './useReducedMotion'

/** Phone version: fewer dots, drawn with plain views, turning in small steps. */
export const greeting = (_: number) => ''
export function Globe({ size }: { size: number; show?: number }) {
  const colors = useTheme()
  const reduced = useReducedMotion()
  const [turn, setTurn] = useState(-95)
  useEffect(() => {
    if (reduced) return
    const t = setInterval(() => setTurn(v => v + 1.2), 120)
    return () => clearInterval(t)
  }, [reduced])
  const c = size / 2, r = size * 0.452
  const dots = []
  for (let i = 0; i < LAND.length; i += 6) {
    const p = project(LAND[i]!, LAND[i + 1]!, turn, r * 0.99)
    if (p.z > 0.05) dots.push(<View key={i} style={{ position: 'absolute', left: c + p.x, top: c + p.y, width: 2.5, height: 2.5, borderRadius: 2, backgroundColor: colors.land, opacity: 0.2 + p.z * 0.75 }} />)
  }
  return <View accessible={false} style={{ width: size, height: size }}>
    <View style={{ position: 'absolute', left: c - r, top: c - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: colors.bg, borderWidth: 2, borderColor: '#43D29B' }} />
    {dots}
  </View>
}
