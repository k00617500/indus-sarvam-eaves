import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { clock } from '../core/clip'
import type { Translation } from '../core/data'
import { nameOf } from '../core/languages'
import { isLang } from '../core/places'
import { useTheme } from '../design/theme'
import { Button, Card, Note, Row, T } from '../design/ui'
import { dropItem, loadItem } from '../platform/storage'
import { copyText } from '../platform/share'
import { useApp } from '../state'
import { Hold } from './Hold'
import { player, playTrack } from './player'
import { say } from './useSay'

const PER = 3
export const clipKey = (at: number) => 'clip:' + at
export const playClip = (h: Translation) => void playTrack({ id: 'saved-' + h.at, title: h.native || 'Recording', seconds: h.seconds, peaks: h.peaks, load: async () => {
  const base64 = await loadItem(clipKey(h.at))
  if (!base64) throw new Error('This recording is no longer on this device.')
  return { sound: { base64 }, note: 'Your recording' }
} })
export const ago = (at: number, now = Date.now()) => { const m = Math.floor((now - at) / 60_000); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : new Date(at).toLocaleDateString() }

/** Page numbers around the current one, five at most. */
export const pagesAround = (page: number, pages: number) => { const from = Math.max(1, Math.min(page - 2, pages - 4)); return Array.from({ length: Math.min(5, pages) }, (_, i) => from + i) }

/** Three at a time, newest first. Archiving hides a row; deleting removes it and its sound for good. */
export function Recent({ only, onOpen }: { only?: 'clips'; onOpen: (h: Translation) => void }) {
  const app = useApp()
  const c = useTheme()
  const [page, setPage] = useState(1)
  const [old, setOld] = useState(false)
  const [note, setNote] = useState('')
  const all = app.data.history.filter(h => !only || h.seconds !== undefined).sort((a, b) => b.at - a.at)
  const shown = all.filter(h => !!h.archived === old), archived = all.filter(h => h.archived).length
  if (!all.length) return null
  const pages = Math.max(1, Math.ceil(shown.length / PER)), at = Math.min(page, pages)
  const change = (h: Translation, archive: boolean) => { app.update(d => ({ history: d.history.map(x => (x.at === h.at ? { ...x, archived: archive } : x)) })); setNote(archive ? 'Moved to the archive.' : 'Back in Recent.') }
  const remove = (h: Translation) => { player.stop('saved-' + h.at); if (h.seconds !== undefined) void dropItem(clipKey(h.at)); app.update(d => ({ history: d.history.filter(x => x.at !== h.at) })); setNote('Deleted.') }
  const step = (label: string, to: number, text: string, off: boolean, on = false) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off, selected: on }} aria-current={on ? 'page' : undefined} disabled={off} onPress={() => setPage(to)}
    style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: on ? c.tint : 'transparent', opacity: off ? .3 : 1 }}><T kind="label" color={on ? c.accent : c.ink}>{text}</T></Pressable>
  return <Card>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <T kind="heading">{old ? 'Archived' : only ? 'Your recordings' : 'Recent'}</T>
      {(archived > 0 || old) && <Button kind="plain" icon={old ? 'arrow-left' : 'archive'} label={old ? 'Back to Recent' : `Archived ${archived}`} onPress={() => { setOld(!old); setPage(1); setNote('') }} />}
    </View>
    {!shown.length && <T kind="small">{old ? 'Nothing is archived.' : 'Everything here is archived.'}</T>}
    {shown.slice((at - 1) * PER, at * PER).map(h => {
      const file = { label: h.archived ? 'Restore' : 'Archive', icon: h.archived ? 'corner-up-left' as const : 'archive' as const, run: () => change(h, !h.archived) }
      const bin = { label: 'Delete permanently', icon: 'trash-2' as const, danger: true, confirm: h.seconds !== undefined ? 'The recording and its words are removed from this device. This cannot be undone.' : 'It is removed from this device. This cannot be undone.', run: () => remove(h) }
      return <Hold key={h.at} title={h.native || h.source} label={`Open ${h.native}`} onPress={() => onOpen(h)} quick={[file, bin]} style={{ borderBottomWidth: 1, borderColor: c.line }}
        acts={[
          ...(h.seconds !== undefined ? [{ label: 'Play the recording', icon: 'play' as const, run: () => playClip(h) }] : []),
          { label: 'Hear it read aloud', icon: 'volume-2', run: () => void say(h.native, h.lang) },
          { label: 'Copy', icon: 'copy', run: () => { void copyText(h.native); setNote('Copied.') } },
          ...(isLang(h.lang) && !app.data.saved.some(s => s.native === h.native) ? [{ label: 'Save to phrasebook', icon: 'bookmark' as const, run: () => { app.update(d => ({ saved: [...d.saved, { native: h.native, roman: h.roman, meaning: h.source, lang: h.lang as never, at: Date.now() }] })); setNote('Saved to your phrasebook.') } }] : []),
          file, bin]}>
        <View style={{ paddingVertical: 10, gap: 2 }}>
          <T lines={2}>{h.native}</T>
          <T kind="small" lines={1}>{[nameOf(h.lang), h.seconds !== undefined ? clock(Math.max(1, h.seconds)) : '', ago(h.at), h.source].filter(Boolean).join(' · ')}</T>
        </View>
      </Hold>
    })}
    <Note text={note} />
    {pages > 1 && <Row style={{ justifyContent: 'center', gap: 2 }}>
      {step('Previous page', at - 1, '<', at === 1)}
      {pagesAround(at, pages).map(n => step(`Page ${n}`, n, String(n), false, n === at))}
      {step('Next page', at + 1, '>', at === pages)}
    </Row>}
  </Card>
}
