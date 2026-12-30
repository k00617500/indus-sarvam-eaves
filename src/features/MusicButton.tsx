import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { IconButton } from '../design/ui'
import { hasMusic, startMusic, stopMusic } from '../platform/music'

/** Music for the landing page. It is off until someone taps, and stops when they leave. */
export function MusicButton() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const stop = () => { stopMusic(); setOn(false) }
    const away = AppState.addEventListener('change', s => { if (s !== 'active') stop() })
    return () => { away.remove(); stopMusic() }
  }, [])
  if (!hasMusic) return null
  return <IconButton icon={on ? 'pause' : 'music'} label={on ? 'Stop the music' : 'Play music'} active={on} onPress={() => { if (on) { stopMusic(); setOn(false) } else setOn(startMusic()) }} />
}
