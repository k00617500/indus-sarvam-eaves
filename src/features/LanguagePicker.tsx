import { Flag } from '../design/Flag'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { findLanguages } from '../core/registry'
import { useTheme } from '../design/theme'
import { Button, T } from '../design/ui'
import { Hold } from './Hold'
import { SearchBar } from './SearchBar'

/** Every language in the registry, with what eaves can really do in it. */
export function LanguagePicker({ label, value, detect, only, onPick, onClose }: { /** Offers just these. */ only?: string[]; label: string; value: string; /** Adds a choice that lets eaves work it out. */ detect?: string; onPick: (code: string) => void; onClose: () => void }) {
  const c = useTheme()
  const [query, setQuery] = useState('')
  const found = findLanguages(query).filter(e => !only || only.includes(e.code))
  return <View style={{ gap: 10, backgroundColor: c.card, borderRadius: 22, padding: 16 }}>
    <T kind="label">{label}</T>
    <SearchBar label={label} value={query} onChange={setQuery} placeholder="Any language, script or code" />
    <ScrollView style={{ maxHeight: 264 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
      {detect && !query && <Hold title={detect} label={detect} acts={[{ label: 'Choose', icon: 'check', run: () => onPick('auto') }]} onPress={() => onPick('auto')} style={{ borderRadius: 10, backgroundColor: value === 'auto' ? c.tint : 'transparent', paddingHorizontal: 10 }}><View style={{ minHeight: 48, justifyContent: 'center' }}><T kind="strong">{detect}</T></View></Hold>}
      {found.map(e => <Hold key={e.code} title={e.name} label={e.name} onPress={() => onPick(e.code)} acts={[{ label: 'Choose', icon: 'check', run: () => onPick(e.code) }, { label: `Hearing by ${e.hear}, voice by ${e.speak}`, icon: 'info', run: () => {} }]}
        style={{ borderRadius: 10, backgroundColor: value === e.code ? c.tint : 'transparent', paddingHorizontal: 10 }}>
        <View style={{ minHeight: 48, justifyContent: 'center', paddingVertical: 4 }}>
          <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Flag code={e.code}/><T style={{flex:1}} kind="strong">{e.name}{e.native !== e.name ? ` · ${e.native}` : ''}</T></View>
          <T kind="small">{e.phrases ? 'Works offline for built-in phrases' : 'Needs internet'}</T>
        </View></Hold>)}
      {!found.length && <T kind="small" style={{ padding: 12 }}>No language matches that.</T>}
    </ScrollView>
    <Button label="Close" onPress={onClose} style={{ alignSelf: 'flex-start' }} />
  </View>
}
