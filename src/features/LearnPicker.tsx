import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useApp } from '../state'
import { PACKS } from '../content/phrases'
import { directory, featured } from '../core/directory'
import { LANGUAGES, NATIVE_NAMES, type Lang } from '../core/places'
import { useTheme } from '../design/theme'
import { Glyph } from '../design/Glyph'
import { Button, Field, Row, T } from '../design/ui'

export function LearnPicker({ compact = false }: { compact?: boolean }) {
  const app = useApp()
  const { targets, target } = app.data.profile
  const select = (l: Lang) => {
    const adding = !targets.includes(l)
    const next = adding ? [...targets,l] : targets.filter(x => x !== l)
    const active = adding ? l : target === l ? next[0] ?? '' : target
    app.update(d => ({ profile: { ...d.profile, targets: next, target: active } }))
  }
  const [limit, setLimit] = useState(compact ? 0 : 4)
  const [query, setQuery] = useState('')
  const c = useTheme()
  const list = featured(query)
  const shown = list.slice(0, query ? Math.max(limit, 5) : limit)
  return <View style={{ gap: 10 }}>

    {compact && <Button icon="chevron-down" label={targets.map(l=>LANGUAGES[l]).join(', ') || 'Choose languages to learn'} onPress={()=>{setQuery('');setLimit(limit ? 0 : 5)}} />}
    {(!compact || limit > 0) && <>
    <Row>
      {!compact && <Button label="Suggest from my region" selected={!target} onPress={() => app.update(d => ({ profile: { ...d.profile, target: '' } }))} />}
      {!compact && targets.map(l => <Button key={l} icon="x" label={'Remove ' + LANGUAGES[l]} selected={target === l} onPress={() => select(l)} />)}
    </Row>
    <Field label="Find a language or region" value={query} onChangeText={q => { setQuery(q); setLimit(compact ? 5 : 4) }} placeholder="Español, East Africa, Tagalog…" />
    {shown.map(l => {
      const [region, speakers] = directory[l]
      const selected = targets.includes(l)
      return <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={LANGUAGES[l]}
        onPress={() => { select(l); setQuery(''); setLimit(compact ? 5 : 4) }} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: selected ? c.tint : c.bg, padding: 14, borderRadius: 16 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <T kind="strong">{LANGUAGES[l]}{NATIVE_NAMES[l] !== LANGUAGES[l] ? ' · ' + NATIVE_NAMES[l] : ''}</T>
          <T kind="small">{region}{speakers ? ' · ' + speakers : ''}</T>
          <T kind="label" color={c.accent}>{PACKS[l] ? 'Offline lessons' : 'AI lessons online'}</T>
        </View>
        <Glyph name={selected ? 'check-circle' : 'circle'} size={19} color={selected ? c.accent : c.muted} />
      </Pressable>
    })}
    {query && !shown.length && <T kind="small">No featured match. Search the world directory in Places and languages.</T>}
    {shown.length < list.length && <Button kind="plain" icon="plus" label={limit === 0 ? 'Browse languages to learn' : 'More languages'} onPress={() => setLimit(shown.length + 6)} />}
    {limit > (compact ? 0 : 4) && <Button kind="plain" label={compact ? 'Done' : 'Show fewer'} onPress={() => setLimit(compact ? 0 : 4)} />}
    </>}
  </View>
}
