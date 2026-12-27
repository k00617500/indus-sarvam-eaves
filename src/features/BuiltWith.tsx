import Svg, { Path } from 'react-native-svg'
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

/** Solid vector paths stay legible on dark backgrounds at every pixel density. */
function SarvamMark({ on = false, width = 112 }) {
  const color = on ? '#7FA8FF' : '#FFFFFF'
  const a = 'M55 3H67V56H55V48C46 62 21 62 14 41C6 13 34 -12 55 10ZM39 12C19 12 19 47 39 47C60 47 60 12 39 12Z'
  return <Svg accessibilityLabel="Sarvam" width={width} height={width * 60 / 360} viewBox="0 0 360 60" fill={color}>
    <Path d="M52 19H39C38 9 15 9 15 17C15 27 54 18 54 41C54 65 2 66 0 39H13C15 51 41 50 41 42C41 32 2 41 2 18C2 -5 50 -6 52 19Z" />
    <Path d={a} fillRule="evenodd" transform="translate(45 0)" />
    <Path d="M120 3H132V14Q138 -1 154 3L153 15Q133 11 133 33V56H120ZM158 3H172L186 44L201 3H215L194 56H179Z" />
    <Path d={a} fillRule="evenodd" transform="translate(200 0)" />
    <Path d="M275 3H287V10C294 -1 312 -2 318 11C329 -6 359 -2 359 23V56H346V25C346 8 323 9 323 26V56H311V25C311 8 288 9 288 26V56H275Z" />
  </Svg>
}

export function BuiltWith() {
  const c = useTheme()
  return <View style={{ alignItems: 'center', gap: 14, borderTopWidth: 1, borderColor: c.line, paddingTop: 28 }}>
    <T kind="label" color={c.muted} style={{ letterSpacing: 3 }}>BUILT WITH</T>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 44, rowGap: 14 }}>
      <Logo label="Sarvam AI">{on => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><SarvamMark on={on} /><Name text="AI" on={on} color="#7FA8FF" /></View>}</Logo>
      <Logo label="Claude Code">{on => <Name text="✳ Claude Code" on={on} color="#D97757" />}</Logo>
      <Logo label="Indus">{on => <Name text="Indus" on={on} color="#FFB457" />}</Logo>
      <Logo label="The Katalyst">{on => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Image source={{ uri: at(on ? 'katalyst.png' : 'katalyst-white.png') }} style={{ width: 28, height: 27 }} resizeMode="contain" /><Name text="The Katalyst" on={on} color="#D6F95B" /></View>}</Logo>
    </View>
  </View>
}

export function SarvamBrand() {
  return <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center', flexWrap: 'wrap' }}>
    <T kind="small">Built with</T><SarvamMark width={95} /><T kind="label">AI</T>
  </View>
}
