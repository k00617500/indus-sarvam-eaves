import { View } from 'react-native'
import { Swipe } from '../motion/Swipe'
import { copyText } from '../platform/share'
import { Hold } from './Hold'
import { IconButton, T } from '../design/ui'
import { useTheme } from '../design/theme'

export function PhraseRow({ native, roman, meaning, onHear, onSave, saved }: {
  native: string; roman: string; meaning: string; onHear: () => void; onSave?: () => void; saved?: boolean
}) {
  const c = useTheme()
  const side = onSave && { label: saved ? 'Remove' : 'Save', icon: saved ? 'trash-2' as const : 'bookmark' as const, run: onSave }
  return <Swipe left={side} right={side}><View style={{ flexDirection: 'row', gap: 4, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line }}>
    <Hold title={native} style={{ flex: 1, minWidth: 0 }} acts={[{ label: 'Hear it', icon: 'volume-2', run: onHear }, { label: 'Copy', icon: 'copy', run: () => void copyText(native) }, ...(side ? [side] : [])]}>
      <T literal kind="heading">{native}</T>
      {roman !== native && <T literal kind="small">{roman}</T>}
      <T literal>{meaning}</T>
    </Hold>
    <IconButton icon="volume-2" label={`Hear ${meaning}`} onPress={onHear} />
    {onSave && <IconButton icon={saved ? 'check' : 'bookmark'} label={saved ? `Remove ${meaning} from saved` : `Save ${meaning}`} active={saved} onPress={onSave} />}
  </View></Swipe>
}
