import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useReducedMotion } from './useReducedMotion'

const COLS = 17, ROWS = 7

/** A field of dots whose middle swells with the sound. `level` is 0 to 1; leave it out to animate on its own. */
export function DotWave({ level, pitch=0, color = '#FFFFFF' }: { level?: number; pitch?: number; color?: string }) {
  const reduced = useReducedMotion()
  const [history,setHistory] = useState<number[]>([])
  useEffect(()=>{if(level!==undefined)setHistory(h=>[...h.slice(1-COLS),level])},[level,pitch])
  const [t, setT] = useState(0)
  useEffect(() => {
    if (reduced || level!==undefined) return
    const timer = setInterval(() => setT(v => v + 1), 90)
    return () => clearInterval(timer)
  }, [reduced,level!==undefined])
  const loud = level ?? 0.55 + 0.35 * Math.sin(t / 4)
  return <View aria-hidden style={{ height: ROWS * 16, justifyContent: 'space-between', alignSelf: 'stretch' }}>
    {Array.from({ length: ROWS }, (_, y) => <View key={y} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 16 }}>
      {Array.from({ length: COLS }, (_, x) => {
        const swell = level!==undefined ? Math.min(1,(history[x+history.length-COLS]??0)*2.8) : Math.sin(Math.PI * (x + 0.5) / COLS) * loud * (0.65 + 0.35 * Math.sin(t / 2 + x * 1.3))
        const near = Math.max(0, swell * 3.4 - Math.abs(y - (ROWS - 1) / 2 + (pitch ? Math.max(-1.5,Math.min(1.5, Math.log2(pitch / 175))) : 0)))
        const size = 3 + Math.min(1, near) * 9
        return <View key={x} style={{ width: 12, alignItems: 'center' }}><View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: 0.3 + Math.min(1, near) * 0.7 }} /></View>
      })}
    </View>)}
  </View>
}
