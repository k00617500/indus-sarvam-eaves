import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { Button, Note, Row } from '../design/ui'

export const liveCamera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
export interface Shot { uri: string; width: number; height: number }

/** The camera inside the page. The picture stays here until it is read. */
export function Camera({ onShot, onClose }: { onShot: (s: Shot) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let stream: MediaStream | undefined, gone = false
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(s => {
      stream = s
      if (gone) return s.getTracks().forEach(t => t.stop())
      video.current!.srcObject = s
      void video.current!.play().catch(() => {})
    }, e => setError((e as DOMException).name === 'NotAllowedError' ? 'Camera access was blocked. Allow it in your browser’s site settings, or choose a photo.' : 'No camera is available. Choose a photo instead.'))
    return () => { gone = true; stream?.getTracks().forEach(t => t.stop()) }
  }, [])
  const take = () => {
    const v = video.current!, canvas = document.createElement('canvas')
    canvas.width = v.videoWidth; canvas.height = v.videoHeight
    canvas.getContext('2d')!.drawImage(v, 0, 0)
    onShot({ uri: canvas.toDataURL('image/jpeg', .92), width: canvas.width, height: canvas.height })
  }
  return <View style={{ gap: 12 }}>
    {!error && <div data-scan={ready ? 'on' : undefined} style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#000', aspectRatio: '4 / 3' }}>
      <video ref={video} muted playsInline aria-label="Camera preview" onLoadedMetadata={() => setReady(true)} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
    </div>}
    <Note text={error} bad />
    <Row style={{ justifyContent: 'center' }}>{!error && <Button kind="primary" icon="camera" label="Take the photo" disabled={!ready} onPress={take} />}<Button label="Close camera" onPress={onClose} /></Row>
  </View>
}
