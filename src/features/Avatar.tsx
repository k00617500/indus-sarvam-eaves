import { Image, View } from 'react-native'
import { useTheme } from '../design/theme'
import { T } from '../design/ui'

/** The person's photo, or their initial. */
export function Avatar({ uri, name, size = 40 }: { uri?: string; name: string; size?: number }) {
  const c = useTheme()
  const style = { width: size, height: size, borderRadius: size / 2 }
  if (uri) return <Image source={{ uri }} accessibilityLabel={`Photo of ${name}`} style={style} />
  return <View style={[style, { alignItems: 'center', justifyContent: 'center', backgroundColor: c.tint }]}>
    <T kind="strong" color={c.accent} style={{ fontSize: size * 0.42, lineHeight: size * 0.6 }}>{name.replace(/^@/, '').slice(0, 1).toUpperCase() || '?'}</T>
  </View>
}
