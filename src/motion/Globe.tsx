import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { LAND } from '../content/land'
import { project } from './geo'
import { PINS } from './pins'
import { useReducedMotion } from './useReducedMotion'

/** Phone version: the same black globe with fewer pixels, turning in small steps. */
export function Globe({ size, show = -1, onPick }: { size: number; show?: number; onPick?: (pin: number) => void; onArea?: (name: string) => void; home?: number }) {
  const reduced = useReducedMotion()
  const [turn, setTurn] = useState(-110)
  useEffect(() => {
    const pin = PINS[show]
    if (pin) return setTurn(-pin.lon)
    if (reduced) return
    const t = setInterval(() => setTurn(v => v + .6), 120)
    return () => clearInterval(t)
  }, [reduced, show])
  const c = size / 2, r = size * .46, dots = []
  for (let i = 0; i < LAND.length; i += 6) {
    const p = project(LAND[i]!, LAND[i + 1]!, turn, r * .985)
    if (p.z > .05) dots.push(<View key={i} style={{ position: 'absolute', left: c + p.x, top: c + p.y, width: 2.6, height: 2.6, backgroundColor: '#FFFFFF', opacity: .22 + p.z * .75 }} />)
  }
  return <View style={{ width: size, height: size }}>
    <View style={{ position: 'absolute', left: c - r, top: c - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: '#000000', borderWidth: 1, borderColor: '#FFFFFF38' }} />
    {dots}
    {PINS.map((pin, i) => { const p = project(pin.lon, pin.lat, turn, r * .985); return p.z > .12 ? <Pressable key={pin.city} accessibilityRole="button" accessibilityLabel={pin.city} hitSlop={14} onPress={() => onPick?.(i)} style={{ position: 'absolute', left: c + p.x - 5, top: c + p.y - 5, width: 10, height: 10, borderRadius: 5, backgroundColor: '#DFFA56' }} /> : null })}
  </View>
}
