import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Platform, Text, View } from 'react-native'
import { useReducedMotion } from '../motion/useReducedMotion'

/** "Now you can, too." in the languages of the people who might read it. */
const LINES: [string, string][] = [
  ['en', 'Now you can, too.'], ['hi', 'अब आप भी कर सकते हैं।'], ['bn', 'এখন আপনিও পারেন।'], ['ta', 'இப்போது உங்களாலும் முடியும்.'], ['te', 'ఇప్పుడు మీరు కూడా చేయగలరు.'],
  ['mr', 'आता तुम्हीही करू शकता.'], ['gu', 'હવે તમે પણ કરી શકો છો.'], ['ur', 'اب آپ بھی کر سکتے ہیں۔'], ['kn', 'ಈಗ ನೀವೂ ಮಾಡಬಹುದು.'], ['ml', 'ഇനി നിങ്ങൾക്കും കഴിയും.'],
  ['pa', 'ਹੁਣ ਤੁਸੀਂ ਵੀ ਕਰ ਸਕਦੇ ਹੋ।'], ['zh', '现在，你也可以。'], ['es', 'Ahora tú también puedes.'], ['ar', 'الآن يمكنك أنت أيضًا.'], ['fr', 'Vous aussi, maintenant.'],
]

/** One line at a time rolls up into place. With reduced motion it stays in English. */
export function RollingLine({ size, height, color, font }: { size: number; height: number; color: string; font?: string }) {
  const reduced = useReducedMotion()
  const [at, setAt] = useState(0)
  const t = useRef(new Animated.Value(1)).current
  useEffect(() => {
    if (reduced) return
    const timer = setInterval(() => setAt(i => (i + 1) % LINES.length), 2400)
    return () => clearInterval(timer)
  }, [reduced])
  useEffect(() => { if (reduced) return; t.setValue(0); Animated.timing(t, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start() }, [at, reduced])
  const [lang, text] = LINES[reduced ? 0 : at]!
  // Room for two lines, so nothing below ever jumps.
  return <View accessibilityLabel="Now you can, too." style={{ height: height * 2, overflow: 'hidden' }}>
    <Animated.View style={{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] }}>
      <Text {...({ lang } as object)} adjustsFontSizeToFit numberOfLines={2} style={{ fontFamily: lang === 'en' || lang === 'es' || lang === 'fr' ? font : undefined, fontSize: lang === 'en' ? size : size * .78, lineHeight: height, letterSpacing: lang === 'en' ? -2 : 0, color }}>{text}</Text>
    </Animated.View>
  </View>
}
