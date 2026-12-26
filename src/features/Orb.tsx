import { Image, Platform, View } from 'react-native'
import { Glyph, type Icon } from '../design/Glyph'

const at = (n: number) => { const file = `/orbs/${n}.png`; return Platform.OS === 'web' ? (process.env.EXPO_BASE_URL ?? '') + file : 'https://eaves-main.vercel.app' + file }
/** A glass sphere, one of eight colours, picked from the name so it never changes. Drawn by scripts/orbs.py. */
export function Orb({ name, size = 46, icon }: { name: string; size?: number; icon?: Icon }) {
  const n = [...name].reduce((a, x) => (a * 31 + x.charCodeAt(0)) % 997, 7) % 8, art = size * 1.25
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {/* The picture includes the glow around the glass, so it is drawn a little larger than the circle. */}
    <Image aria-hidden source={{ uri: at(n) }} style={{ position: 'absolute', width: art, height: art, left: (size - art) / 2, top: (size - art) / 2 }} />
    {/* In its own view, so it is drawn over the picture. */}
    {icon && <View><Glyph name={icon} size={size * .38} color="#FFFFFF" /></View>}
  </View>
}
