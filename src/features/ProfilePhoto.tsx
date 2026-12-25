import * as Picker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useState } from 'react'
import { Button, Card, Note, Row, T } from '../design/ui'
import { useApp } from '../state'
import { Avatar } from './Avatar'

/** A square photo, shrunk before it is kept on this device. */
export function ProfilePhoto() {
  const app = useApp()
  const { name, handle, avatar } = app.data.profile
  const [error, setError] = useState('')
  const set = (value: string | undefined) => app.update(d => ({ profile: { ...d.profile, avatar: value } }))
  async function choose() {
    setError('')
    try {
      const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], exif: false, allowsEditing: true, aspect: [1, 1] })
      if (result.canceled) return
      const a = result.assets[0]!
      const side = Math.min(a.width, a.height)
      const context = ImageManipulator.manipulate(a.uri)
      context.crop({ originX: (a.width - side) / 2, originY: (a.height - side) / 2, width: side, height: side }).resize({ width: 256 })
      const out = await (await context.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true })
      if (!out.base64) throw Error()
      set('data:image/jpeg;base64,' + out.base64)
    } catch { setError('Could not use that photo. Try another one.') }
  }
  return <Card tone="violet">
    <Row style={{ gap: 16 }}>
      <Avatar uri={avatar} name={name || handle || 'You'} size={88} />
      <Row style={{ flex: 1 }}>
        <T kind="heading">{name || 'Your profile'}</T>
        {!!handle && <T kind="small">@{handle.replace(/^@/, '')}</T>}
      </Row>
    </Row>
    <Row>
      <Button icon="image" label={avatar ? 'Change photo' : 'Add photo'} onPress={() => void choose()} />
      {avatar && <Button label="Remove photo" onPress={() => set(undefined)} />}
    </Row>
    <T kind="small">Your photo stays on this device. The community page shows only your handle.</T>
    <Note text={error} bad />
  </Card>
}
