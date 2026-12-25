import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Platform, View } from 'react-native'
import { PACKS } from '../content/phrases'
import { LANGUAGES, type Lang } from '../core/places'
import { useTheme } from '../design/theme'
import { T } from '../design/ui'
import { fx } from './fx'
import { useReducedMotion } from './useReducedMotion'

const LANGS: Lang[] = ['hi-IN', 'ta-IN', 'zh', 'es', 'bn-IN', 'ar', 'ja', 'te-IN', 'fr', 'ko', 'mr-IN', 'th', 'kn-IN', 'ru', 'sw', 'tl']
const hello = (l: Lang) => PACKS[l]!.greet0!.native
const native = Platform.OS !== 'web'

/** "Hello", turning over from one language to the next. */
export function HelloTurn() {
  const reduced = useReducedMotion()
  const [i, setI] = useState(0)
  const t = useRef(new Animated.Value(1)).current
  useEffect(() => {
    if (reduced) return
    const tick = setInterval(() => {
      Animated.timing(t, { toValue: 0, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: native }).start(() => {
        setI(n => (n + 1) % LANGS.length)
        Animated.timing(t, { toValue: 1, duration: 420, easing: Easing.out(Easing.back(1.6)), useNativeDriver: native }).start()
      })
    }, 2200)
    return () => clearInterval(tick)
  }, [reduced])
  const lang = LANGS[i]!
  return <View accessible={false} style={{ minHeight: 76, overflow: 'hidden', justifyContent: 'center' }}>
    <Animated.View style={{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
      <T kind="script" style={{ fontSize: 34, lineHeight: 48 }}>{hello(lang)}</T>
      <T kind="eyebrow">{LANGUAGES[lang]}</T>
    </Animated.View>
  </View>
}

/** A band of greetings that drifts past and stops under the pointer. Decorative. */
export function HelloTicker() {
  const c = useTheme()
  return <View accessible={false} aria-hidden style={{ overflow: 'hidden', borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 16 }}>
    <View {...fx('ticker')} style={{ flexDirection: 'row' }}>
      {[...LANGS, ...LANGS].map((l, i) => <View key={i} style={{ paddingHorizontal: 22, alignItems: 'center' }}>
        <T kind="script" style={{ fontSize: 24, lineHeight: 34 }}>{hello(l)}</T>
        <T kind="small">{LANGUAGES[l]}</T>
      </View>)}
    </View>
  </View>
}
