import { Image, Platform, Pressable, Text, View } from 'react-native'
import { sans, useTheme } from '../design/theme'
import { T } from '../design/ui'

const at = (file: string) => (Platform.OS === 'web' ? `${process.env.EXPO_BASE_URL ?? ''}/logos/${file}` : `https://eaves-main.vercel.app/logos/${file}`)
/** White at rest, each in its own colour under the pointer or a finger. */
function Logo({ label, children }: { label: string; children: (on: boolean) => React.ReactNode }) {
  return <Pressable accessibilityLabel={label} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
    {state => children(state.pressed || !!(state as { hovered?: boolean }).hovered)}
  </Pressable>
}
const Name = ({ text, on, color }: { text: string; on: boolean; color: string }) => <Text style={{ fontFamily: sans, fontSize: 22, fontWeight: '600', letterSpacing: -.3, color: on ? color : '#FFFFFF' }}>{text}</Text>

export function BuiltWith() {
  const c = useTheme()
  return <View style={{ alignItems: 'center', gap: 14, borderTopWidth: 1, borderColor: c.line, paddingTop: 28 }}>
    <T kind="label" color={c.muted} style={{ letterSpacing: 3 }}>BUILT WITH</T>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 44, rowGap: 14 }}>
      <Logo label="Sarvam AI">{on => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Image source={{ uri: at(on ? 'sarvam-blue.png' : 'sarvam.png') }} style={{ width: 112, height: 18 }} resizeMode="contain" /><Name text="AI" on={on} color="#7FA8FF" /></View>}</Logo>
      <Logo label="Claude Code">{on => <Name text="✳ Claude Code" on={on} color="#D97757" />}</Logo>
      <Logo label="Indus">{on => <Name text="Indus" on={on} color="#FFB457" />}</Logo>
      <Logo label="The Katalyst">{on => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Image source={{ uri: at(on ? 'katalyst.png' : 'katalyst-white.png') }} style={{ width: 28, height: 27 }} resizeMode="contain" /><Name text="The Katalyst" on={on} color="#D6F95B" /></View>}</Logo>
    </View>
  </View>
}
