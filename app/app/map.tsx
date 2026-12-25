import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { countryAt, pinLabel, type Point } from '../../src/core/map'
import { preparePost, readPost, type Post } from '../../src/core/posts'
import { Button, Card, Note, Row, Screen, T } from '../../src/design/ui'
import { PinMap } from '../../src/features/PinMap'
import { loadPosts } from '../../src/platform/storage'

/** The map on its own: find a place, pin it, and see where your posts were written. */
export default function MapScreen() {
  const router = useRouter()
  const [pin, setPin] = useState<Point>()
  const [posts, setPosts] = useState<Post[]>([])
  const [note, setNote] = useState('')
  useEffect(() => {
    void loadPosts().then(raw => {
      const rows: unknown = JSON.parse(raw ?? '[]')
      if (Array.isArray(rows)) setPosts(rows.map(readPost).filter((p): p is Post => !!p?.pin))
    }).catch(() => setNote('Your pinned posts could not be loaded.'))
  }, [])
  return <Screen title="Map" width={1080}>
    <PinMap tall pin={pin} onPin={setPin} others={posts.map(p => ({ at: p.pin!, label: p.caption || p.phrase }))} />
    {pin && <Button kind="primary" icon="edit" label="Post from this place" onPress={() => { preparePost('', '', pin); router.push('/app/journal') }} />}
    <T kind="heading">Pinned posts</T>
    <Note text={note} bad />
    {!posts.length && !note && <T kind="small">Posts you pin to a place appear here and on the map. They stay on this device.</T>}
    {posts.map(p => <Pressable key={p.at} accessibilityRole="button" accessibilityLabel={`Select the place of ${p.caption || p.phrase}`} onPress={() => setPin(p.pin)}><Card>
      <Row style={{ justifyContent: 'space-between' }}><T kind="label">{countryAt(p.pin!) ?? 'Approximate place'}</T><T kind="small">{pinLabel(p.pin!)}</T></Row>
      <View><T>{p.caption || p.phrase}</T></View>
    </Card></Pressable>)}
  </Screen>
}
