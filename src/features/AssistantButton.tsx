import { useRouter } from 'expo-router'
import { Pressable } from 'react-native'
import { useApp } from '../state'
import { useLayout } from '../design/ui'
import { Avatar } from './Avatar'
import { act } from '../motion/fx'

/** The person's own animal waits in the corner of every page and opens the assistant. */
export function AssistantButton() {
  const router = useRouter()
  const { side, short } = useLayout()
  const { animal } = useApp().data.profile
  if (short) return null
  return <Pressable {...act('halo')} accessibilityRole="button" accessibilityLabel="Ask the assistant" onPress={() => router.push('/app/assistant')}
    style={({ pressed }) => ({ position: 'absolute', right: side ? 22 : 14, bottom: side ? 22 : 14, zIndex: 20, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#57CC99', backgroundColor: '#0E0F13', transform: [{ scale: pressed ? .92 : 1 }] })}>
    <Avatar animal={animal ?? 'myna'} name="Eaves" size={50} /></Pressable>
}
