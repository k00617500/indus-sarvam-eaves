import { View } from 'react-native'
import { Swipe } from '../motion/Swipe'
import { IconButton, T } from '../design/ui'
import { useTheme } from '../design/theme'

export function PhraseRow({ native, roman, meaning, onHear, onSave, saved }: {
  native: string; roman: string; meaning: string; onHear: () => void; onSave?: () => void; saved?: boolean
}) {
  const c = useTheme()
  const side = onSave && { label: saved ? 'Remove' : 'Save', icon: saved ? 'trash-2' as const : 'bookmark' as const, run: onSave }
  return <Swipe left={side} right={side}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line }}>
    <View style={{ flex: 1 }}>
      <T kind="script" style={{ fontSize: 24, lineHeight: 34 }}>{native}</T>
      <T kind="small">{roman}</T>
      <T>{meaning}</T>
    </View>
    <IconButton icon="volume-2" label={`Hear ${meaning}`} onPress={onHear} />
    {onSave && <IconButton icon={saved ? 'check' : 'bookmark'} label={saved ? `Remove ${meaning} from saved` : `Save ${meaning}`} active={saved} onPress={onSave} />}
  </View></Swipe>
}
