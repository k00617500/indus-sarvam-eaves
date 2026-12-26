import { Screen } from '../../src/design/ui'
import { Rooms } from '../../src/features/Rooms'

export default function RoomsScreen() {
  return <Screen width={1080} title="Rooms" lead="Public rooms for everyone on Eaves. No sign-up."><Rooms /></Screen>
}
