import { useState } from 'react'
import { Platform, Pressable, View } from 'react-native'
import { clock } from '../core/clip'
import { Glyph, type Icon } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, T } from '../design/ui'
import { isShown, player, RATES, usePlayer, useShown, type Track } from './tracks'

const Small = ({ icon, label, on, onPress, disabled }: { icon: Icon; label: string; on?: boolean; onPress: () => void; disabled?: boolean }) => {
  const c = useTheme()
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on, disabled }} aria-pressed={on} disabled={disabled} onPress={onPress}
    style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, opacity: disabled ? .35 : 1, backgroundColor: on ? c.tint : 'transparent' }}><Glyph name={icon} size={17} color={on ? c.accent : c.ink} /></Pressable>
}

/** The sound itself, as bars when its shape is known. Tap or use the arrow keys to move. */
function Line({ peaks, share, onSeek, label, now, max }: { peaks?: number[]; share: number; onSeek?: (share: number) => void; label: string; now: number; max: number }) {
  const c = useTheme()
  const [width, setWidth] = useState(0)
  const go = (n: number) => onSeek?.(Math.max(0, Math.min(1, n)))
  const keys = Platform.OS === 'web' ? { onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(share + (e.key === 'ArrowRight' ? .05 : -.05)) } } } : {}
  return <Pressable {...(keys as object)} accessibilityRole="adjustable" accessibilityLabel={label} aria-valuenow={Math.round(now)} aria-valuemin={0} aria-valuemax={Math.round(max)} disabled={!onSeek} onLayout={e => setWidth(e.nativeEvent.layout.width)}
    onPress={e => { const n = e.nativeEvent as { locationX?: number; offsetX?: number }; go((n.locationX ?? n.offsetX ?? 0) / width) }}
    style={{ flex: 1, minWidth: 60, height: 44, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
    {peaks?.length ? <View pointerEvents="none" style={{ flex: 1, height: 36, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {peaks.map((p, i) => <View key={i} style={{ flex: 1, minWidth: 1, height: Math.max(3, p * 34), borderRadius: 2, backgroundColor: i / peaks.length < share ? c.accent : c.rim }} />)}
    </View> : <View pointerEvents="none" style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: c.rim, overflow: 'hidden' }}><View style={{ width: `${share * 100}%`, height: 4, backgroundColor: c.accent }} /></View>}
  </Pressable>
}

/** Play, pause, replay, move, speed and loop, for one sound. */
export function Player({ track, bar }: { track: Track; bar?: boolean }) {
  const c = useTheme()
  const now = usePlayer()
  const [rates, setRates] = useState(false)
  const on = now.track?.id === track.id
  useShown(bar ? '' : track.id)
  const state = on ? now.state : 'idle', time = on ? now.time : 0, length = (on && now.duration) || track.seconds || 0
  const share = length ? Math.min(1, time / length) : 0
  const timed = !on || now.timed
  return <View style={{ gap: 4 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={state === 'playing' ? 'Pause' : state === 'loading' ? 'Loading' : state === 'paused' ? 'Resume' : 'Play'} aria-busy={state === 'loading'} onPress={() => player.toggle(track)}
        style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.action, opacity: state === 'loading' ? .55 : 1 }}>
        <Glyph name={state === 'playing' ? 'pause' : state === 'loading' ? 'loader' : 'play'} size={18} color="#12160A" />
      </Pressable>
      {timed ? <Line peaks={track.peaks} share={share} now={time} max={length} label="Position in the sound" onSeek={on && length ? s => player.seek(s * length) : undefined} />
        : <T kind="small" style={{ flex: 1 }}>{state === 'playing' ? 'Reading aloud' : 'Device voice'}</T>}
      {timed && (length > 0 || on) && <T kind="small" style={{ fontVariant: ['tabular-nums'] }}>{clock(time)} / {length ? clock(Math.max(1, Math.round(length))) : '…'}</T>}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Small icon="rotate-ccw" label="Play from the start" disabled={!on || state === 'loading'} onPress={player.replay} />
      <Small icon="refresh-cw" label={now.loop ? 'Stop repeating' : 'Repeat'} on={now.loop} onPress={player.loop} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Speed, now ${now.rate}`} aria-expanded={rates} onPress={() => setRates(!rates)} style={{ minWidth: 48, height: 44, alignItems: 'center', justifyContent: 'center' }}><T kind="label">{now.rate}×</T></Pressable>
      <View accessibilityLiveRegion="polite" style={{ flex: 1 }}>{on && (now.error ? <T kind="small" color={c.danger}>{now.error}</T> : <T kind="small">{state === 'loading' ? 'Getting the sound…' : now.note || track.note || ''}</T>)}</View>
    </View>
    {rates && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{RATES.map(r => <Button key={r} label={`${r}×`} selected={r === now.rate} onPress={() => { player.rate(r); setRates(false) }} style={{ paddingHorizontal: 11 }} />)}</View>}
  </View>
}

/** Appears at the bottom for any sound that has no player of its own on the page. */
export function PlayerBar() {
  const c = useTheme()
  const now = usePlayer()
  if (!now.track || now.track.id.startsWith("episode|") || isShown(now.track.id)) return null
  // Frosted: what is behind it stays visible, softened.
  const glass = Platform.OS === 'web' ? { backdropFilter: 'blur(22px) saturate(1.6)', WebkitBackdropFilter: 'blur(22px) saturate(1.6)', boxShadow: '0 14px 40px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.14)' } : {}
  return <View style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
    <View style={[{ width: '100%', maxWidth: 760, alignSelf: 'center', borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: Platform.OS === 'web' ? 'rgba(52,56,74,.42)' : c.card, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 }, glass as object]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><T kind="label" style={{ flex: 1 }} lines={1}>{now.track.title}</T><Small icon="x" label="Close the player" onPress={() => player.stop()} /></View>
      <Player track={now.track} bar />
    </View>
  </View>
}
