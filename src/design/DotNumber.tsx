import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useReducedMotion } from '../motion/useReducedMotion'
import { useTheme } from './theme'

// 3x5 dot digits, drawn with plain views.
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111']

export function DotNumber({ value, dot = 7, color, label }: { value: number; dot?: number; color?: string; label: string }) {
  const c = useTheme()
  const reduced = useReducedMotion()
  // Counts up to the value when it appears.
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const target = Math.max(0, Math.round(value))
    if (reduced || !target) return setShown(target)
    let step = 0
    const tick = setInterval(() => { step++; setShown(Math.round(target * Math.min(1, step / 18))); if (step >= 18) clearInterval(tick) }, 40)
    return () => clearInterval(tick)
  }, [value, reduced])
  return <View accessible accessibilityRole="image" accessibilityLabel={`${value} ${label}`} aria-label={`${value} ${label}`} style={{ flexDirection: 'row', gap: dot * 1.4 }}>
    {String(shown).split('').map((d, i) => (
      <View key={i} style={{ width: dot * 3 + 4, flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
        {DIGITS[+d]!.split('').map((on, j) => <View key={j} style={{ width: dot, height: dot, borderRadius: dot, backgroundColor: color ?? c.ink, opacity: on === '1' ? 1 : 0.08 }} />)}
      </View>))}
  </View>
}
