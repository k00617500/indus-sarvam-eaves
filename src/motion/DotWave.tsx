import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useReducedMotion } from './useReducedMotion'

const ROWS = [5, 9, 13, 15, 13, 9, 5]

/** A field of dots that breathes, and swells with the live microphone level. */
export function DotWave({ level, active, color }: { level: number; active: boolean; color: string }) {
  const reduced = useReducedMotion()
  const [t, setT] = useState(0)
  useEffect(() => {
    if (reduced) return
    const tick = setInterval(() => setT(n => n + 1), active ? 80 : 220)
    return () => clearInterval(tick)
  }, [reduced, active])
  return <View accessible={false} style={{ gap: 7, alignItems: 'center' }}>
    {ROWS.map((count, row) => <View key={row} style={{ flexDirection: 'row', gap: 9 }}>
      {Array.from({ length: count }, (_, i) => {
        const far = Math.hypot(i - (count - 1) / 2, (row - 3) * 1.6)
        const wave = (Math.sin(far * 0.9 - t * (active ? 0.7 : 0.35)) + 1) / 2
        const size = 3 + (active ? level * 6 * wave : wave)
        return <View key={i} style={{ width: 9, height: 9, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: size, height: size, borderRadius: size, backgroundColor: color, opacity: 0.18 + wave * (active ? 0.82 : 0.5) }} />
        </View>
      })}
    </View>)}
  </View>
}
