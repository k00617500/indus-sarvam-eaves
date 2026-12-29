import { Flag } from '../design/Flag'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useApp } from '../state'
import { PACKS } from '../content/phrases'
import { adopt } from '../core/adopt'
import { directory, featured } from '../core/directory'
import { nameOf } from '../core/languages'
import { findLanguages } from '../core/registry'
import { isLang, NATIVE_NAMES } from '../core/places'
import { useTheme } from '../design/theme'
import { Glyph } from '../design/Glyph'
import { Button, Row, T } from '../design/ui'
import { SearchBar } from './SearchBar'

/** Choose what to learn. Well known languages first; a search reaches every language in the world list. */
export function LearnPicker({ compact = false }: { compact?: boolean }) {
  const app = useApp()
  const { targets, target } = app.data.profile
  const select = (code: string) => {
    if (!adopt(code)) return
    if (compact) {
      app.update(d => ({ profile: { ...d.profile, targets: [...new Set([code, ...targets])], target: code } }))
      setLimit(0)
      return
    }
    const next = targets.includes(code) ? targets : [...targets, code]
    app.update(d => ({ profile: { ...d.profile, targets: next, target: code } }))
  }
  const least = compact ? 0 : 4
  const [limit, setLimit] = useState(least)
  const [query, setQuery] = useState('')
  const c = useTheme()
  const list = query.trim() ? [...new Set([...featured(query), ...findLanguages(query).map(e => e.code)])].filter(l => l !== 'en-IN') : featured('')
  const shown = list.slice(0, query ? Math.max(limit, 6) : limit)
  return <View style={{ gap: 12 }}>
    {targets.length >= 3 && <T kind="small">You can focus on three languages. Finish all three or delete one language’s progress before adding another.</T>}
    {compact && <Button flag={target||undefined} icon="chevron-down" label={(target && nameOf(target)) || 'Choose languages to learn'} onPress={() => { setQuery(''); setLimit(limit ? 0 : 5) }} />}
    {(!compact || limit > 0) && <>
      {!compact && targets.length > 0 && <Row>{targets.map(l => <Button flag={l} key={l} label={nameOf(l) ?? l} selected={target === l} onPress={() => select(l)} style={{ borderRadius: 22 }} />)}</Row>}
      <SearchBar label="Find a language or region" value={query} onChange={q => { setQuery(q); setLimit(compact ? 5 : 4) }} placeholder="Any language or region" />
      {shown.map(l => {
        const [region, speakers] = (isLang(l) && directory[l]) || [], selected = compact ? target === l : targets.includes(l as never), name = nameOf(l) ?? l, own = isLang(l) ? NATIVE_NAMES[l] : name
        return <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={name} onPress={() => { select(l); setQuery(''); setLimit(compact ? 0 : 4) }}
          style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: selected ? c.tint : c.pane, paddingHorizontal: 18, paddingVertical: 12, minHeight: 64, borderRadius: 22 }}>
          <Flag code={l}/><View style={{ flex: 1, gap: 2 }}><T kind="strong">{name}{own !== name ? ` · ${own}` : ''}</T><T kind="small">{[region, speakers, isLang(l) && PACKS[l] ? 'works offline' : ''].filter(Boolean).join(' · ') || 'Lessons online'}</T></View>
          <Glyph name={selected ? 'check-circle' : 'circle'} size={20} color={selected ? c.accent : c.muted} />
        </Pressable>
      })}
      {!!query && !shown.length && <T kind="small">No language matches that. Try another spelling.</T>}
      <Row>{shown.length < list.length && <Button kind="plain" icon="plus" label="More languages" onPress={() => setLimit(shown.length + 6)} />}
        {limit > least && <Button kind="plain" label={compact ? 'Done' : 'Show fewer'} onPress={() => { setLimit(least); setQuery('') }} />}</Row>
    </>}
  </View>
}
