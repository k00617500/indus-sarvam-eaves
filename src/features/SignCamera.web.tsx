import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { shapeOf } from '../core/signs'
import { Button, Note, Row, T } from '../design/ui'
import { loadHands, type Hands } from '../platform/hands'
import { BONES } from './HandShape'
import type { SignProps } from './SignCamera'

export type { SignProps } from './SignCamera'
export const signCamera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

/** A mirror with the hand's joints drawn on top. No picture is kept or sent. */
export function SignCamera({ onHands, onClose }: SignProps) {
  const video = useRef<HTMLVideoElement>(null), layer = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'camera' | 'model' | 'on'>('camera')
  const [error, setError] = useState('')
  const tell = useRef(onHands)
  tell.current = onHands
  useEffect(() => {
    let gone = false, stream: MediaStream | undefined, hands: Hands | undefined, frame = 0
    const start = async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } } }) } catch (e) {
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
          g.lineWidth = cv.width / 160; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath()
          for (const [a, b] of BONES) { g.moveTo(found[a]!.x * cv.width, found[a]!.y * cv.height); g.lineTo(found[b]!.x * cv.width, found[b]!.y * cv.height) }
          g.stroke(); g.fillStyle = '#80ED99'
          for (const i of [4, 8, 12, 16, 20]) { g.beginPath(); g.arc(found[i]!.x * cv.width, found[i]!.y * cv.height, cv.width / 90, 0, 7); g.fill() }
        }
        const aspect = v.videoWidth / v.videoHeight
        tell.current(result.landmarks.map(found => ({ at, hand: shapeOf(found, aspect), x: found[0]!.x * aspect, y: found[0]!.y, size: Math.max(...found.map(q => Math.hypot((q.x - found[0]!.x) * aspect, q.y - found[0]!.y))) || 1 })), at)
      }
      look()
    }
    void start()
    return () => { gone = true; cancelAnimationFrame(frame); stream?.getTracks().forEach(t => t.stop()) }
  }, [])
  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' } as const
  return <View style={{ gap: 12 }}>
    {!error && <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#000', aspectRatio: '4 / 3' }}>
      <video ref={video} muted playsInline aria-label="Camera, shown like a mirror" style={fill} />
      <canvas ref={layer} aria-hidden style={fill} />
    </div>}
    {!error && state !== 'on' && <T kind="small">{state === 'camera' ? 'Waiting for the camera…' : 'Loading the hand tracker, about 20 MB the first time…'}</T>}
    <Note text={error} bad />
    <Row style={{ justifyContent: 'center' }}><Button label="Close camera" onPress={onClose} /></Row>
  </View>
}
