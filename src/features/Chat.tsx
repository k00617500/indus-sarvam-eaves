import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Modal, Platform, Pressable, TextInput, Vibration, View } from 'react-native'
import { EDIT_MS, REACTIONS, VOICE_SECONDS, type Seen } from '../../worker/talk'
import { Glyph, type Icon } from '../design/Glyph'
import { sans, useTheme } from '../design/theme'
import { Button, IconButton, Note, T } from '../design/ui'
import { copyText } from '../platform/share'
import { canRecord, recordNote, type Note as Recorded } from '../platform/voiceNote'
import { Orb } from './Orb'
import { playTrack, player, usePlayer } from './tracks'
import { translateLine } from './translateLine'

export const clock = (at: number) => { const d = new Date(at); return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) }
const length = (s: number) => `0:${String(s).padStart(2, '0')}`
export interface Extra { label: string; icon: Icon; run: () => void; /** Asked a second time. */ sure?: boolean }

/** One message. Hold it, or right-click, for reactions and everything else that can be done to it. */
export function Bubble({ line, who, side, onReact, onEdit, onUnsend, onHide, load, extra = [] }: {
  line: Seen; who: string; side?: ReactNode; onReact: (emoji: string) => void; onEdit: () => void; onUnsend: () => void; onHide: () => void; load: () => Promise<string>; extra?: Extra[]
}) {
  const c = useTheme()
  const [menu, setMenu] = useState(false), [time, setTime] = useState(false), [before, setBefore] = useState(false), [meaning, setMeaning] = useState(''), [sure, setSure] = useState(''), [near, setNear] = useState(false)
  const box = useRef<ComponentRef<typeof View>>(null)
  const now = usePlayer(), id = 'note-' + line.id, playing = now.track?.id === id && now.state === 'playing'
  useEffect(() => {
    if (Platform.OS !== 'web') return
    const el = box.current as unknown as HTMLElement, open = (e: Event) => { e.preventDefault(); setSure(''); setMenu(true) }
    el.addEventListener('contextmenu', open)
    return () => el.removeEventListener('contextmenu', open)
  }, [])
  const hold = () => { if (Platform.OS === 'web') navigator.vibrate?.(12); else Vibration.vibrate(12); setSure(''); setMenu(true) }
  const hear = () => now.track?.id === id ? player.toggle() : void playTrack({ id, title: who ? `Voice message from ${who}` : 'Your voice message', seconds: line.voice, load: async () => ({ sound: { uri: await load() } }) })
  const translate = () => { setMeaning('Translating…'); void translateLine(line.text).then(setMeaning, e => setMeaning((e as Error).message)) }
  const acts: Extra[] = [
    ...(line.voice ? [] : [{ label: 'Translate', icon: 'repeat' as Icon, run: translate }, { label: 'Copy', icon: 'copy' as Icon, run: () => void copyText(line.text).catch(() => {}) }]),
    ...(line.mine && !line.voice && Date.now() - line.at < EDIT_MS ? [{ label: 'Edit', icon: 'edit-3' as Icon, run: onEdit }] : []),
    ...(line.was ? [{ label: 'See before the edit', icon: 'clock' as Icon, run: () => setBefore(true) }] : []),
    { label: 'Delete for you', icon: 'eye-off', run: onHide },
    ...(line.mine ? [{ label: 'Delete for everyone', icon: 'trash-2' as Icon, run: onUnsend, sure: true }] : []),
    ...extra,
  ]
  const bubble = { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, borderBottomRightRadius: line.mine ? 6 : 20, borderBottomLeftRadius: line.mine ? 20 : 6, backgroundColor: line.mine ? '#22577A' : c.pane, borderWidth: line.mine ? 0 : 1, borderColor: c.rim }
  return <View style={{ flexDirection: line.mine ? 'row-reverse' : 'row', gap: 10, alignItems: 'flex-end' }} {...(Platform.OS === 'web' ? { onMouseEnter: () => setNear(true), onMouseLeave: () => setNear(false) } as object : {})}>
    {side}
    <View style={{ flexShrink: 1, maxWidth: '82%', alignItems: line.mine ? 'flex-end' : 'flex-start', gap: 4 }}>
      {!line.mine && !!who && <T kind="small">@{who}</T>}
      <View style={{ flexDirection: line.mine ? 'row-reverse' : 'row', alignItems: 'center', gap: 4 }}>
        <View ref={box} style={{ flexShrink: 1 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${line.mine ? 'You' : who}: ${line.voice ? `voice message, ${line.voice} seconds` : line.text}`} accessibilityHint="Hold for reactions and more"
            delayLongPress={380} onLongPress={hold} onPress={line.voice ? hear : () => setTime(!time)} style={({ pressed }) => [bubble, { opacity: pressed ? .8 : 1 }, Platform.OS === 'web' && ({ WebkitTouchCallout: 'none', userSelect: 'none' } as object)]}>
            {line.voice ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Orb name={who || line.id} size={38} icon={playing ? 'pause' : 'play'} />
              <View accessibilityElementsHidden style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>{Array.from({ length: 22 }, (_, i) => <View key={i} style={{ width: 3, borderRadius: 2, height: 6 + ((line.at / 7 + i * i * 13) % 17), backgroundColor: playing && i / 22 < now.time / line.voice ? c.action : '#FFFFFF66' }} />)}</View>
              <T kind="label">{length(line.voice)}</T></View>
              : <T>{line.text}</T>}
            {!!meaning && <T kind="small" style={{ marginTop: 4 }}>{meaning}</T>}
          </Pressable>
          {line.reactions.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: -6, alignSelf: line.mine ? 'flex-end' : 'flex-start', paddingHorizontal: 8 }}>
            {line.reactions.map(r => <Pressable key={r.emoji} accessibilityRole="button" accessibilityLabel={`${r.n} reacted ${r.emoji}`} aria-pressed={line.reacted === r.emoji} onPress={() => onReact(r.emoji)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, height: 26, borderRadius: 13, backgroundColor: c.card, borderWidth: 1, borderColor: line.reacted === r.emoji ? c.action : c.rim }}>
              <T style={{ fontSize: 14, lineHeight: 18 }}>{r.emoji}</T>{r.n > 1 && <T kind="small">{r.n}</T>}</Pressable>)}</View>}
        </View>
        {/* A mouse has no long press, so a small button appears beside the message. It is always there for the keyboard. */}
        <Pressable accessibilityRole="button" accessibilityLabel={`More for this message`} onPress={hold} onFocus={() => setNear(true)} onBlur={() => setNear(false)} style={{ width: 30, height: 36, alignItems: 'center', justifyContent: 'center', opacity: near ? 1 : 0 }}><Glyph name="more-horizontal" size={16} color={c.muted} /></Pressable>
      </View>
      {before && !!line.was && <T kind="small">Before: {line.was}</T>}
      {(time || line.edited) && <Pressable disabled={!line.was} accessibilityRole={line.was ? 'button' : undefined} onPress={() => setBefore(!before)}><T kind="small">{[time && clock(line.at), line.edited && (line.was ? `Edited · ${before ? 'hide' : 'see'} before` : 'Edited')].filter(Boolean).join(' · ')}</T></Pressable>}
    </View>
    {menu && <Modal visible transparent animationType="fade" onRequestClose={() => setMenu(false)} accessibilityViewIsModal>
      <Pressable accessibilityLabel="Close" onPress={() => setMenu(false)} style={{ flex: 1, backgroundColor: '#000000A0', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 10 }}>
        <Pressable accessible={false} onPress={() => {}} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 2, backgroundColor: c.card, borderRadius: 30, padding: 6, borderWidth: 1, borderColor: c.line }}>
          {REACTIONS.map(e => <Pressable key={e} accessibilityRole="button" accessibilityLabel={`React ${e}`} aria-pressed={line.reacted === e} onPress={() => { setMenu(false); onReact(e) }}
            style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: line.reacted === e || pressed ? c.tint : 'transparent' })}><T style={{ fontSize: 26, lineHeight: 34 }}>{e}</T></Pressable>)}
        </Pressable>
        <Pressable accessible={false} onPress={() => {}} style={{ width: '100%', maxWidth: 320, backgroundColor: c.card, borderRadius: 16, padding: 8, borderWidth: 1, borderColor: c.line }}>
          {acts.map(a => <Button key={a.label} kind="plain" icon={a.icon} label={sure === a.label ? 'Tap again to confirm' : a.label} style={{ justifyContent: 'flex-start', minHeight: 46 }}
            onPress={() => { if (a.sure && sure !== a.label) return setSure(a.label); setMenu(false); a.run() }} />)}
        </Pressable>
      </Pressable>
    </Modal>}
  </View>
}

/** The box for writing, editing or recording a message. */
export function Composer({ label, placeholder, text, onText, editing, onCancelEdit, onSend, onVoice, off, above }: {
  label: string; placeholder: string; text: string; onText: (t: string) => void; editing?: boolean; onCancelEdit: () => void; onSend: () => void
  onVoice: (data: string, seconds: number) => void; off?: boolean; above?: ReactNode
}) {
  const c = useTheme()
  const [recording, setRecording] = useState<{ stop: (send: boolean) => void }>(), [seconds, setSeconds] = useState(0), [why, setWhy] = useState('')
  const live = useRef<{ stop: (send: boolean) => void }>(undefined), starting = useRef(false), here = useRef(true), send = useRef(onVoice)
  /** A recording that reached the limit. It waits here for a tap. */
  const [held, setHeld] = useState<Recorded>()
  send.current = onVoice
  // Leaving the chat throws the recording away. Nothing is sent without a tap.
  useEffect(() => { here.current = true; return () => { here.current = false; live.current?.stop(false) } }, [])
  useEffect(() => { if (!recording) return; setSeconds(0); const t = setInterval(() => setSeconds(s => Math.min(VOICE_SECONDS, s + 1)), 1000); return () => clearInterval(t) }, [recording])
  async function record() {
    if (off || starting.current || live.current || held) return
    starting.current = true; setWhy('')
    try {
      const got = await recordNote(VOICE_SECONDS, (note, reason, full) => { live.current = undefined; setRecording(undefined); if (reason) setWhy(reason); if (note && full) setHeld(note); else if (note) send.current(note.data, note.seconds) })
      // The chat was left while the browser was still asking for the microphone.
      if (!here.current) return got.stop(false)
      live.current = got; setRecording(got)
    } catch (e) { setWhy((e as Error).message) } finally { starting.current = false }
  }
  return <View style={{ gap: 8 }}>
    {above}
    <Note text={why} bad />
    {editing && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Glyph name="edit-3" size={14} color={c.muted} /><T kind="small" style={{ flex: 1 }}>Editing your message</T><Button kind="plain" label="Cancel" onPress={onCancelEdit} /></View>}
    {recording ? <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 48 }}>
      <IconButton icon="trash-2" label="Throw this recording away" onPress={() => recording.stop(false)} />
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger }} />
      <View accessibilityLiveRegion="polite" style={{ flex: 1 }}><T kind="label">Recording {length(seconds)} of {length(VOICE_SECONDS)}</T></View>
      <IconButton icon="send" label="Send voice message" active onPress={() => recording.stop(true)} />
    </View> : held ? <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 48 }}>
      <IconButton icon="trash-2" label="Throw this recording away" onPress={() => setHeld(undefined)} />
      <View accessibilityLiveRegion="polite" style={{ flex: 1 }}><T kind="label">Stopped at {length(held.seconds)}. Send it?</T></View>
      <IconButton icon="send" label="Send voice message" active onPress={() => { setHeld(undefined); send.current(held.data, held.seconds) }} />
    </View> : <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
      <TextInput accessibilityLabel={label} value={text} onChangeText={onText} multiline maxLength={500} placeholder={placeholder} placeholderTextColor={c.muted}
        onKeyPress={e => { const k = e as unknown as { key?: string; shiftKey?: boolean; preventDefault: () => void }; if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); onSend() } }}
        style={{ flex: 1, minWidth: 0, minHeight: 48, maxHeight: 130, borderRadius: 24, borderWidth: 1, borderColor: c.rim, paddingHorizontal: 18, paddingVertical: 12, fontFamily: sans, fontSize: 16, color: c.ink, backgroundColor: c.card }} />
      {!text && !editing && canRecord ? <IconButton icon="mic" label="Record a voice message" onPress={() => void record()} />
        : <IconButton icon={editing ? 'check' : 'send'} label={editing ? 'Save the change' : 'Send'} active={!!text.trim()} onPress={onSend} />}
    </View>}
  </View>
}
