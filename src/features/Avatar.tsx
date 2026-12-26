import { Image, View } from 'react-native'
import { isAnimal } from '../core/animals'
import { useTheme } from '../design/theme'
import { T } from '../design/ui'
import { Portrait } from './Creature'

/** The person's photo, then their animal, then their initial. */
export function Avatar({ uri, animal, name, size = 40 }: { uri?: string; animal?: string; name: string; size?: number }) {
  const c = useTheme()
  const style = { width: size, height: size, borderRadius: size / 2 }
  if (uri) return <Image source={{ uri }} accessibilityLabel={`Photo of ${name}`} style={style} />
  if (animal && isAnimal(animal)) return <Portrait id={animal} size={size} />
  return <View style={[style, { alignItems: 'center', justifyContent: 'center', backgroundColor: c.tint }]}>
    <T kind="strong" color={c.accent} style={{ fontSize: size * 0.42, lineHeight: size * 0.6 }}>{name.replace(/^@/, '').slice(0, 1).toUpperCase() || '?'}</T>
  </View>
}
