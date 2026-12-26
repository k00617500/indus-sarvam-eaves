import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { Button, Note, Row } from '../design/ui'
import { play } from '../platform/sound'

export const liveCamera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
export interface Shot { uri: string; width: number; height: number }

/** The camera inside the page, with a shutter, a light and a lens switch. The picture stays here until it is read. */
export function Camera({ onShot, onClose, onChoose }: { onShot: (s: Shot) => void; onClose: () => void; onChoose?: () => void }) {
  const video = useRef<HTMLVideoElement>(null), track = useRef<MediaStreamTrack>(undefined)
  const [back, setBack] = useState(true)
  const [ready, setReady] = useState(false)
  const [lamp, setLamp] = useState<boolean>()
  const [many, setMany] = useState(false)
  const [flash, setFlash] = useState(0)
  const [spot, setSpot] = useState<{ x: number; y: number; n: number }>()
  const [error, setError] = useState('')
  useEffect(() => {
    let stream: MediaStream | undefined, gone = false
    setReady(false); setLamp(undefined)
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: back ? 'environment' : 'user' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(async s => {
      stream = s
      if (gone || !video.current) return s.getTracks().forEach(t => t.stop())
      video.current.srcObject = s; void video.current.play().catch(() => {})
      const t = track.current = s.getVideoTracks()[0]
      if ((t?.getCapabilities?.() as { torch?: boolean } | undefined)?.torch) setLamp(false)
      const all = await navigator.mediaDevices.enumerateDevices().catch(() => [])
      if (!gone) setMany(all.filter(d => d.kind === 'videoinput').length > 1)
    }, e => { if (!gone) setError((e as DOMException).name === 'NotAllowedError' ? 'Camera access was blocked. Allow it in your browser’s site settings, or choose a photo.' : 'No camera is available. Choose a photo instead.') })
    return () => { gone = true; stream?.getTracks().forEach(t => t.stop()) }
  }, [back])
  const light = () => { const on = !lamp; void track.current?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }).then(() => setLamp(on), () => setLamp(undefined)) }
  const take = () => {
    const v = video.current
    if (!v || !ready || flash) return
    const canvas = document.createElement('canvas'); canvas.width = v.videoWidth; canvas.height = v.videoHeight
    canvas.getContext('2d')!.drawImage(v, 0, 0)
    navigator.vibrate?.(15); play('flip'); setFlash(1)
    const uri = canvas.toDataURL('image/jpeg', .92)
    setTimeout(() => onShot({ uri, width: canvas.width, height: canvas.height }), 220)
  }
  if (error) return <View style={{ gap: 12, flex: 1, justifyContent: 'center' }}><Note text={error} bad /><Row style={{ justifyContent: 'center' }}>{onChoose && <Button kind="primary" icon="image" label="Choose photo" onPress={onChoose} />}<Button label="Close camera" onPress={onClose} /></Row></View>
  return <div className="eaves-cam" data-ready={ready || undefined}>
    <video ref={video} muted playsInline aria-label="Camera preview" data-mirror={!back || undefined} onLoadedMetadata={() => setReady(true)}
      onClick={e => { const b = e.currentTarget.getBoundingClientRect(); setSpot({ x: e.clientX - b.left, y: e.clientY - b.top, n: (spot?.n ?? 0) + 1 }); void track.current?.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {}) }} />
    <div className="frame" aria-hidden><i /><i /><i /><i /><b /></div>
    {spot && <span key={spot.n} className="spot" aria-hidden style={{ left: spot.x, top: spot.y }} />}
    <div className="hint" role="status">{ready ? 'Fit the words inside the frame' : 'Starting the camera…'}</div>
    <div className="top"><button type="button" aria-label="Close camera" onClick={onClose}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      {lamp !== undefined && <button type="button" aria-label={lamp ? 'Turn the light off' : 'Turn the light on'} aria-pressed={lamp} onClick={light}><svg viewBox="0 0 24 24"><path d="M13 2L5 14h6l-1 8 8-12h-6z" /></svg></button>}</div>
    <div className="bar">
      {onChoose ? <button type="button" aria-label="Choose photo" onClick={onChoose}><svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01" /></svg></button> : <span />}
      <button type="button" className="shutter" aria-label="Take the photo" disabled={!ready} onClick={take}><span /></button>
      {many ? <button type="button" aria-label="Switch camera" onClick={() => setBack(!back)}><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5" /></svg></button> : <span />}
    </div>
    {flash > 0 && <div className="flash" aria-hidden />}
  </div>
}
