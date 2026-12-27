import { Screen } from '../../src/design/ui'
import { Playbooks } from '../../src/features/Playbooks'
import { useApp } from '../../src/state'

export default function Audiobook() {
  const app = useApp()
  return <Screen title="Audiobook" width={1120}>
    <Playbooks key={app.lang + app.data.profile.native} />
  </Screen>
}
