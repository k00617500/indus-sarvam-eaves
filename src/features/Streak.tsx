import { useEffect, useRef } from 'react'
import { Animated, Easing, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { dayKey } from '../core/data'
import { useTheme } from '../design/theme'
import { Card, T } from '../design/ui'
import { useReducedMotion } from '../motion/useReducedMotion'
import { useApp } from '../state'

const OUTER = 'M12 1.5C12.6 5.2 15 6.9 16.9 9.1C18.6 11 19.6 13 19.6 15.3C19.6 19.7 16.2 23 12 23C7.8 23 4.4 19.8 4.4 15.4C4.4 12.6 5.7 10.4 7.3 8.7C7.6 10.3 8.2 11.3 9.2 11.9C8.8 7.9 10 4.2 12 1.5Z'
const INNER = 'M12.2 12.2C12.6 14 15.4 15.1 15.4 18C15.4 20.1 13.9 21.6 12 21.6C10.1 21.6 8.6 20.2 8.6 18.2C8.6 15.7 11.2 14.8 12.2 12.2Z'
let ids = 0
/** A flame that sways while the streak is alive. */
export function Flame({ size = 24, lit = true, sway }: { size?: number; lit?: boolean; sway?: boolean }) {
  const reduced = useReducedMotion(), v = useRef(new Animated.Value(0)).current, id = useRef(`flame${++ids}`).current
  useEffect(() => { if (!sway || !lit || reduced) return; const run = Animated.loop(Animated.sequence([1, 0].map(toValue => Animated.timing(v, { toValue, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: false })))); run.start(); return () => run.stop() }, [sway, lit, reduced])
  return <Animated.View aria-hidden style={{ width: size, height: size, transform: [{ scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) }] }}>
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs><LinearGradient id={id} x1="0" y1="1" x2="0" y2="0"><Stop offset="0" stopColor="#FF4D6D" /><Stop offset=".55" stopColor="#FF8A3D" /><Stop offset="1" stopColor="#FFD166" /></LinearGradient></Defs>
      <Path d={OUTER} fill={lit ? `url(#${id})` : '#2A2C38'} /><Path d={INNER} fill={lit ? '#FFF1B8' : '#383B4A'} />
    </Svg>
  </Animated.View>
}

/** One flame for each day of this week. A day lights up as soon as something is practised on it. */
export function StreakCard() {
  const app = useApp(), c = useTheme(), now = new Date(), today = dayKey(now.getTime())
  const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); const key = dayKey(d.getTime()); return { letter, key, lit: app.activeDays.has(key), today: key === today } })
  const lit = app.activeDays.has(today)
  return <Card style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, paddingVertical: 18 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexGrow: 1 }}>
      <Flame size={54} lit={app.streak > 0} sway />
      <View><T kind="title">{app.streak} {app.streak === 1 ? 'day' : 'days'}</T><T kind="small">{lit ? 'Today is lit.' : app.streak ? 'Answer one question to keep it burning.' : 'Answer one question to light it.'}</T></View>
    </View>
    <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, justifyContent: 'space-between', maxWidth: 380 }}>{days.map(d => <View key={d.key} accessible accessibilityLabel={`${d.key}, ${d.lit ? 'practised' : 'not practised'}`} style={{ alignItems: 'center', gap: 4 }}>
      <Flame size={28} lit={d.lit} /><T kind="small" color={d.today ? c.accent : c.muted}>{d.letter}</T></View>)}</View>
  </Card>
}
