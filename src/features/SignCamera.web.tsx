import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { shapeOf } from '../core/signs'
import { Button, IconButton, Note, Row, T } from '../design/ui'
import { loadHands, type Hands } from '../platform/hands'
import { CaptureArt } from './CaptureArt'
import { BONES } from './HandShape'
import type { SignProps } from './SignCamera'

export type { SignProps } from './SignCamera'
export const signCamera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

/** A mirror with the hand's joints drawn on top. No picture is kept or sent. */
export function SignCamera({ onHands, onClose, box }: SignProps) {
  const video = useRef<HTMLVideoElement>(null), layer = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'camera' | 'model' | 'on'>('camera')
  const [error, setError] = useState('')
  const tell = useRef(onHands)
  tell.current = onHands
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    let gone = false, stream: MediaStream | undefined, hands: Hands | undefined, frame = 0
    const start = async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } }) } catch (e) {
        return setError((e as DOMException).name === 'NotAllowedError' ? 'Camera access was blocked. Allow it in your browser’s site settings.' : 'No camera is available on this device.')
      }
      if (gone) return stream.getTracks().forEach(t => t.stop())
      const v = video.current!
      v.srcObject = stream
      await v.play().catch(() => {})
      setState('model')
      try { hands = await loadHands() } catch { stream.getTracks().forEach(t => t.stop()); return setError('The hand tracker could not load. Check your connection and try again.') }
      if (gone) return
      setState('on')
      let last = -1
      const look = () => {
        frame = requestAnimationFrame(look)
        if (v.currentTime === last || !v.videoWidth) return
        last = v.currentTime
        const at = performance.now()
        let result
        try { result = hands!.detectForVideo(v, at) } catch { cancelAnimationFrame(frame); stream!.getTracks().forEach(t => t.stop()); return setError('The hand tracker stopped. Close the camera and try again.') }
        const cv = layer.current!, g = cv.getContext('2d')!
        if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight }
        g.clearRect(0, 0, cv.width, cv.height)
        for (const found of result.landmarks) {
          // Thin, light lines, so the person still sees their own hand.
          g.lineWidth = cv.width / 420; g.lineCap = 'round'; g.strokeStyle = '#ffffff70'; g.beginPath()
          for (const [a, b] of BONES) { g.moveTo(found[a]!.x * cv.width, found[a]!.y * cv.height); g.lineTo(found[b]!.x * cv.width, found[b]!.y * cv.height) }
          g.stroke()
          g.fillStyle='#dbff57'
          for(const i of [4,8,12,16,20]) { g.beginPath(); g.arc(found[i]!.x*cv.width,found[i]!.y*cv.height,cv.width/165,0,Math.PI*2); g.fill() }
        }
        const aspect = v.videoWidth / v.videoHeight
        tell.current(result.landmarks.map(found => ({ at, hand: shapeOf(found, aspect), x: found[0]!.x * aspect, y: found[0]!.y, size: Math.max(...found.map(q => Math.hypot((q.x - found[0]!.x) * aspect, q.y - found[0]!.y))) || 1 })), at)
      }
      look()
    }
    void start()
    // The camera light never stays on for a page nobody is looking at.
    const hidden = () => { if (document.hidden) close.current() }
    document.addEventListener('visibilitychange', hidden)
    return () => { gone = true; document.removeEventListener('visibilitychange', hidden); cancelAnimationFrame(frame); stream?.getTracks().forEach(t => t.stop()) }
  }, [])
  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', transform: 'scaleX(-1)' } as const
  const wait = error || state === 'on' ? '' : state === 'camera' ? 'Waiting for the camera…' : 'Loading the hand tracker, about 20 MB the first time…'
  return <View style={{ gap: 12 }}>
    {(!error || box) && <div style={{ position: 'relative', minWidth:0, maxWidth:'100%', boxSizing:'border-box', border:'2px dashed #ffffff55',borderRadius: 22, overflow: 'hidden', background: '#000', width:'100%',aspectRatio:'4 / 3',maxHeight:box?.height ?? '70vh' }}>
      {!error && <video ref={video} muted playsInline aria-label="Camera, shown like a mirror" style={fill} />}
      {!error && <canvas ref={layer} aria-hidden style={fill} />}
      {(error || wait) && <div aria-hidden style={{ position: 'absolute', inset: '0 0 48px', display: 'grid', placeItems: 'center' }}><CaptureArt kind="camera" size={120} /></div>}
      {box && <div style={{ position: 'absolute', top: 6, right: 6 }}><IconButton icon="x" label="Close camera" onPress={onClose} /></div>}
      {box && (error || wait) && <div style={{ position: 'absolute', left: 8, right: 8, bottom: 8 }}>{error ? <Note text={error} bad /> : <T kind="small">{wait}</T>}</div>}
    </div>}
    {!box && !!wait && <T kind="small">{wait}</T>}
    {!box && <Note text={error} bad />}
    {!box && <Row style={{ justifyContent: 'center' }}><Button label="Close camera" onPress={onClose} /></Row>}
  </View>
}
