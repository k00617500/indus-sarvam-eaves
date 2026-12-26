import { useState } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import { Glyph } from '../design/Glyph'
import { sans, useTheme } from '../design/theme'
import { act } from '../motion/fx'

/** A pill search box with a clear button. */
export function SearchBar({ label, value, onChange, onSubmit, placeholder }: { onSubmit?: () => void; label: string; value: string; onChange: (t: string) => void; placeholder: string }) {
  const c = useTheme()
  const [on, setOn] = useState(false)
  return <View {...act('box')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderRadius: 26, paddingHorizontal: 18, backgroundColor: c.soft, borderWidth: 1.5, borderColor: on ? c.accent : 'transparent' }}>
    <Glyph name="search" size={18} color={on ? c.accent : c.muted} />
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} onSubmitEditing={onSubmit} returnKeyType="search" placeholder={placeholder} placeholderTextColor={c.muted} autoCorrect={false}
      onFocus={() => setOn(true)} onBlur={() => setOn(false)} style={{ flex: 1, minWidth: 0, fontSize: 16, fontFamily: sans, color: c.ink, paddingVertical: 12, outlineStyle: 'none' } as never} />
    {!!value && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChange('')} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name="x" size={16} color={c.muted} />
    </Pressable>}
  </View>
}
