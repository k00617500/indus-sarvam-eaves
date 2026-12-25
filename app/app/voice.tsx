import { Screen } from '../../src/design/ui'
import { VoiceSetup } from '../../src/features/VoiceSetup'

export default function Voice() {
  return <Screen title="Your voice" lead="Record yourself once, and hear every translation in your own voice."><VoiceSetup /></Screen>
}
