import { useRouter } from 'expo-router'
import { Button, Screen, T } from '../src/design/ui'

/** A mistyped or old link. */
export default function NotFound() {
  const router = useRouter()
  return <Screen title="This page is not here">
    <T>The link may be old or have a typing mistake.</T>
    <Button kind="primary" icon="home" label="Go to the start" onPress={() => router.replace('/')} />
  </Screen>
}
