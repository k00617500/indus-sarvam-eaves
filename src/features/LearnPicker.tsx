import { useState } from 'react'
import { View } from 'react-native'
import { PACKS } from '../content/phrases'
import { LANGUAGES, MOST_SPOKEN, NATIVE_NAMES, type Lang } from '../core/places'
import { canTranslate } from '../core/support'
import { Button, Row, T } from '../design/ui'

const GROUPS: [string, Lang[]][] = [
  ['Lessons built in, no key needed', MOST_SPOKEN.filter(l => PACKS[l])],
  ['Lessons with your Sarvam key', [...MOST_SPOKEN, 'pa-IN' as const].filter(l => !PACKS[l] && canTranslate(l))],
  ['No lessons yet', MOST_SPOKEN.filter(l => !PACKS[l] && !canTranslate(l))],
]

/** Every language to learn, grouped by what eaves can really do with it today. */
export function LearnPicker({ value, onPick, auto }: { value: Lang | ''; onPick: (l: Lang | '') => void; auto: string }) {
  const [all, setAll] = useState(false)
  return (
    <View style={{ gap: 12 }}>
      <Row><Button label={auto} selected={!value} onPress={() => onPick('')} /></Row>
      {GROUPS.slice(0, all ? GROUPS.length : 1).map(([title, list]) => <View key={title} style={{ gap: 8 }}>
        <T kind="eyebrow">{title} · {list.length}</T>
        <Row>{list.map(l => <Button key={l} label={NATIVE_NAMES[l] === LANGUAGES[l] ? LANGUAGES[l] : `${LANGUAGES[l]} · ${NATIVE_NAMES[l]}`} selected={value === l} onPress={() => onPick(l)} />)}</Row>
      </View>)}
      <Row><Button kind="plain" icon={all ? 'chevron-up' : 'chevron-down'} label={all ? 'Show fewer' : 'Show all languages'} onPress={() => setAll(!all)} /></Row>
    </View>)
}
