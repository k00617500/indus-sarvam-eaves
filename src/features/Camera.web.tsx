import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { Button, Note, Row } from '../design/ui'
import { CaptureArt } from './CaptureArt'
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
  const [zoom, setZoom] = useState(1)
  /** The lens zooms itself when it can. Otherwise the picture is enlarged and cropped here. */
  const lens = useRef<{ min: number; max: number }>(undefined)
  const fingers = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef<{ gap: number; zoom: number }>(undefined)
  const most = lens.current ? Math.min(10, lens.current.max / lens.current.min) : 5
  const zoomTo = (want: number) => { const z = Math.max(1, Math.min(most, want)); setZoom(z); if (lens.current) void track.current?.applyConstraints({ advanced: [{ zoom: lens.current.min * z } as MediaTrackConstraintSet] }).catch(() => { lens.current = undefined }) }
  const gap = () => { const [a, b] = [...fingers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  useEffect(() => {
    let stream: MediaStream | undefined, gone = false
    setReady(false); setLamp(undefined); setZoom(1); lens.current = undefined
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: back ? 'environment' : 'user' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(async s => {
      stream = s
      if (gone || !video.current) return s.getTracks().forEach(t => t.stop())
      video.current.srcObject = s; void video.current.play().catch(() => {})
      const t = track.current = s.getVideoTracks()[0]
      if ((t?.getCapabilities?.() as { torch?: boolean } | undefined)?.torch) setLamp(false)
      const range = (t?.getCapabilities?.() as { zoom?: { min: number; max: number } } | undefined)?.zoom
      if (range && range.min > 0 && range.max > range.min) lens.current = range
      const all = await navigator.mediaDevices.enumerateDevices().catch(() => [])
      if (!gone) setMany(all.filter(d => d.kind === 'videoinput').length > 1)
    }, e => { if (!gone) setError((e as DOMException).name === 'NotAllowedError' ? 'Camera access was blocked. Allow it in your browser’s site settings, or choose a photo.' : 'No camera is available. Choose a photo instead.') })
    return () => { gone = true; stream?.getTracks().forEach(t => t.stop()) }
  }, [back])
  const light = () => { const on = !lamp; void track.current?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }).then(() => setLamp(on), () => setLamp(undefined)) }
  const take = () => {
    const v = video.current
    if (!v || !ready || flash) return
    const canvas = document.createElement('canvas'); const k = lens.current ? 1 : zoom, w = v.videoWidth / k, h = v.videoHeight / k; canvas.width = Math.round(w); canvas.height = Math.round(h)
    canvas.getContext('2d')!.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, 0, 0, canvas.width, canvas.height)
    navigator.vibrate?.(15); play('flip'); setFlash(1)
    const uri = canvas.toDataURL('image/jpeg', .92)
    setTimeout(() => onShot({ uri, width: canvas.width, height: canvas.height }), 220)
  }
  if (error) return <View style={{ gap: 12, flex: 1, justifyContent: 'center' }}><View style={{ alignItems: 'center' }}><CaptureArt kind="camera" size={148} /></View><Note text={error} bad /><Row style={{ justifyContent: 'center' }}>{onChoose && <Button kind="primary" icon="image" label="Choose photo" onPress={onChoose} />}<Button label="Close camera" onPress={onClose} /></Row></View>
  return <div className="eaves-cam" data-ready={ready || undefined} onWheel={e => { if (ready) zoomTo(zoom * Math.exp(-e.deltaY * .0015)) }}
    onPointerDown={e => { fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.current.size === 2) pinch.current = { gap: gap(), zoom } }}
    onPointerMove={e => { if (!fingers.current.has(e.pointerId)) return; fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch.current?.gap && fingers.current.size === 2) zoomTo(pinch.current.zoom * gap() / pinch.current.gap) }}
    onPointerUp={e => { fingers.current.delete(e.pointerId); pinch.current = undefined }} onPointerCancel={e => { fingers.current.delete(e.pointerId); pinch.current = undefined }} onPointerLeave={e => { fingers.current.delete(e.pointerId); pinch.current = undefined }}>
    <video ref={video} muted playsInline style={lens.current || zoom === 1 ? undefined : { transform: `scale(${zoom})${back ? '' : ' scaleX(-1)'}`, transition: 'transform .12s' }} aria-label="Camera preview" data-mirror={!back || undefined} onLoadedMetadata={() => setReady(true)}
      onClick={e => { const b = e.currentTarget.getBoundingClientRect(); setSpot({ x: e.clientX - b.left, y: e.clientY - b.top, n: (spot?.n ?? 0) + 1 }); void track.current?.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {}) }} />
    {!ready && <div className="waiting" aria-hidden><CaptureArt kind="camera" size={148} /></div>}
    <div className="frame" aria-hidden><i /><i /><i /><i /><b /></div>
    {spot && <span key={spot.n} className="spot" aria-hidden style={{ left: spot.x, top: spot.y }} />}
    <div className="hint" role="status">{ready ? 'Fit the words inside the frame' : 'Starting the camera…'}</div>
    {ready && <div className="zoom" role="group" aria-label="Zoom">{[1, 2, 3, 5].filter(z => z <= most).map(z => <button key={z} type="button" aria-label={`Zoom ${z} times`} aria-pressed={Math.abs(zoom - z) < .1} onClick={() => zoomTo(z)}>{z}×</button>)}{![1, 2, 3, 5].some(z => Math.abs(zoom - z) < .1) && <span>{zoom.toFixed(1)}×</span>}</div>}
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
