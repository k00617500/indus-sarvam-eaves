import { useEffect, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { clock, type Clip } from '../core/clip'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, IconButton, Note, Row, T } from '../design/ui'
import { forget } from '../platform/audio'
import { Player } from './Player'
import { player } from './tracks'
import { useRecording } from './useRecording'

const BARS = 48
/** The last few seconds of the microphone, newest on the right. Flat when nothing is heard. */
function Live({ levels, quiet }: { levels: number[]; quiet: boolean }) {
  const c = useTheme()
  const last = levels.slice(-BARS)
  return <View aria-hidden style={{ height: 88, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 3 }}>
    {Array.from({ length: BARS }, (_, i) => { const v = last[i - (BARS - last.length)] ?? 0; return <View key={i} style={{ flex: 1, height: Math.max(3, Math.min(84, v * 130)), borderRadius: 2, backgroundColor: quiet || !v ? c.rim : c.accent }} /> })}
  </View>
}

/** One recording from start to playback. The clip stays on the page until it is deleted or replaced. */
export function Recorder({ clip, onClip, busy, status, limit, note, small, asIs }: {
  clip: Clip | null; onClip: (clip: Clip | null) => void; busy?: boolean; /** What is happening to the clip now. */ status?: string; limit?: number; note?: string; small?: boolean; /** Record the voice unfiltered. */ asIs?: boolean
}) {
  const c = useTheme()
  const [error, setError] = useState('')
  const rec = useRecording(onClip, setError, limit, asIs)
  const [id] = useState(() => 'clip-' + Math.random().toString(36).slice(2))
  const old = useRef(clip)
  // Free the old sound once a new one takes its place.
  useEffect(() => { if (old.current && old.current !== clip) forget(old.current.uri); old.current = clip }, [clip])
  const clear = () => { player.stop(id); setError(''); onClip(null) }
  const begin = () => { clear(); void rec.start() }
  const phase = rec.recording ? (rec.paused ? 'Paused' : rec.pitch || (rec.levels.at(-1) ?? 0) > .05 ? 'Hearing you' : 'Listening') : rec.cleaning ? 'Cleaning up the sound…' : status || (clip ? 'Your recording' : 'Tap to record')
  return <View style={{ gap: 14, flexGrow: 1, justifyContent: 'space-between' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {rec.recording && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: rec.paused ? c.muted : c.danger }} />}
      <View accessibilityLiveRegion="polite" style={{ flex: 1 }}><T kind="label">{phase}</T></View>
      {rec.recording && <T kind="label" style={{ fontVariant: ['tabular-nums'] }}>{clock(rec.seconds)}</T>}
    </View>
    {rec.recording ? <Live levels={rec.levels} quiet={rec.paused} /> : clip ? <Player track={{ id, title: 'Your recording', seconds: clip.seconds, peaks: clip.peaks, load: async () => ({ sound: { uri: clip.uri } }) }} />
      : <View style={{ height: small ? 40 : 88, justifyContent: 'center' }}><View style={{flexDirection:'row',gap:4,alignItems:'center',justifyContent:'center'}}>{[5,9,16,10,24,13,7,17,29,12].map((v,i)=><View key={i} style={{width:4,height:v,borderRadius:3,backgroundColor:c.accent,opacity:.25+.07*i}}/>)}<Glyph name="mic" size={small?28:44} color={c.accent}/>{[12,29,17,7,13,24,10,16,9,5].map((v,i)=><View key={i} style={{width:4,height:v,borderRadius:3,backgroundColor:c.accent,opacity:.88-.07*i}}/>)}</View></View>}
    {rec.recording ? <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
      <IconButton icon="trash-2" label="Discard this recording" onPress={rec.cancel} />
      <Pressable accessibilityRole="button" accessibilityLabel="Stop recording" onPress={rec.stop} style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: c.danger }}><View style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: c.danger }} /></Pressable>
      <IconButton icon={rec.paused ? 'mic' : 'pause'} label={rec.paused ? 'Resume recording' : 'Pause recording'} onPress={rec.paused ? rec.resume : rec.pause} />
    </View> : clip ? <Row style={{ justifyContent: 'center' }}>
      <Button icon="mic" label="Record again" disabled={busy} onPress={begin} /><Button icon="trash-2" label="Delete" disabled={busy} onPress={clear} />
    </Row> : <Pressable accessibilityRole="button" accessibilityLabel="Start recording" disabled={busy || rec.cleaning} onPress={begin}
      style={({ pressed }) => ({ width: 76, height: 76, borderRadius: 38, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', backgroundColor: c.action, opacity: busy || rec.cleaning ? .4 : pressed ? .8 : 1 })}><Glyph name="mic" size={30} color="#12160A" /></Pressable>}
    <Note text={error} bad />
    {note && <T kind="small" center>{note}</T>}
  </View>
}
