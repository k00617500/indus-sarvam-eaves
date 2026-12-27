import { useEffect, useSyncExternalStore } from 'react'
import { Platform, View } from 'react-native'
import { useTheme } from '../design/theme'
import { T } from '../design/ui'
import { isDemo } from '../platform/demo'
import { API } from '../providers/sarvam'

/** One ping for the whole tab, however many headers show the number. */
let count = 0, timer: ReturnType<typeof setInterval> | undefined
const watching = new Set<() => void>()
const id = (() => {
  const fresh = () => Array.from({ length: 16 }, () => Math.floor(Math.random() * 36).toString(36)).join('')
  try {
    const old = sessionStorage.getItem('eaves-presence')
    if (old && /^[a-z0-9]{16}$/.test(old)) return old
    const key = fresh()
    sessionStorage.setItem('eaves-presence', key)
    return key
  } catch { return fresh() }
})()
async function ping() {
  if (Platform.OS === 'web' && document.hidden) return
  try {
    const r = await fetch(`${API}/social?with=live&id=${id}`), json = await r.json() as { here?: number }
    count = r.ok && Number.isInteger(json.here) ? json.here! : 0
  } catch { count = 0 }
  watching.forEach(f => f())
}
const watch = (f: () => void) => { watching.add(f); return () => { watching.delete(f) } }

/** How many people have Eaves open. Shows nothing when that cannot be asked, rather than a made-up number. */
export function LiveCount() {
  const c = useTheme()
  const n = useSyncExternalStore(watch, () => count, () => 0)
  useEffect(() => { if (timer || isDemo) return; void ping(); timer = setInterval(() => void ping(), 45_000) }, [])
  if (!n) return null
  return <View accessibilityLabel={`${n} on Eaves now`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, borderWidth: 1, borderColor: c.rim, paddingHorizontal: 10, paddingVertical: 4 }}>
    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#80ED99' }} />
    <T kind="small" style={{ fontVariant: ['tabular-nums'] }}>{n} online</T>
  </View>
}
