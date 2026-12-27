import { Redirect, useGlobalSearchParams, usePathname, useRouter } from 'expo-router'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Glyph } from '../design/Glyph'
import { useTheme } from '../design/theme'
import { Button, T, Wordmark } from '../design/ui'
import { personaOf } from '../core/demoData'
import { demoAccount, enterDemo, leaveDemo } from '../platform/account'
import { isDemo } from '../platform/demo'
import { checkPin, clearPin, hasPin, setPin } from '../platform/devicePin'
import { isOpen, onKeys, stayOpen } from '../platform/keys'
import { loadItem, saveItem } from '../platform/storage'
import { useApp } from '../state'
import { Avatar } from './Avatar'

const Lock = createContext<{ lock: (change: boolean) => void; open: boolean }>({ lock: () => {}, open: false })
export const useLock = () => useContext(Lock)
const canDemo = Platform.OS === 'web'
/** Everyone starts with this PIN and has to choose their own right after it. */
const STARTER = '0000'
type Step = 'checking' | 'first' | 'unlock' | 'change' | 'choose' | 'confirm' | 'open' | 'error'
const TITLES: Record<Step, string> = { checking: '', open: '', first: 'Your starter PIN is 0000', unlock: 'Enter your PIN', change: 'Enter your current PIN', choose: 'Choose your own PIN', confirm: 'Type it once more', error: 'This browser blocks storage' }
const HINTS: Record<Step, string> = { checking: '', open: '', unlock: '', change: '', first: 'Type 0000. You choose your own next.', choose: 'Four digits you will remember.', confirm: '', error: 'Eaves keeps everything on this device. Leave private browsing, or allow storage for this site.' }

/** A PIN for this device. The landing page, the privacy page and the start page stay open to everyone. */
export function DeviceLock({ children }: { children: ReactNode }) {
  const path = usePathname().replace(/(.)\/$/, '$1'), app = useApp()
  const [step, set] = useState<Step>('checking')
  const away = useRef(0)
  const gate = useCallback(() => { set('checking'); void hasPin().then(yes => set(yes ? isOpen() ? 'open' : 'unlock' : 'first'), () => set('error')) }, [])
  useEffect(() => {
    if (isDemo) return
    gate()
    const sub = AppState.addEventListener('change', s => {
      if (s !== 'active') away.current = Date.now()
      else if (away.current && Date.now() - away.current > 1_800_000) { stayOpen(false); gate() }
    })
    return () => sub.remove()
  }, [gate])
  const lock = useCallback((change: boolean) => { if (isDemo) return; if (change) return set('change'); stayOpen(false); gate() }, [gate])
  const value = { lock, open: isDemo || step === 'open' }
  const { step: page } = useGlobalSearchParams<{ step?: string }>()
  const intro = path === '/onboarding' && !app.data.onboarded && /^(?:[0-5])$/.test(page ?? '0')
  const free = intro || path === '/' || path === '/about' || path === '/privacy' || path === '/start'
  const pad = !value.open && (!free || ['change', 'choose', 'confirm'].includes(step))
  // Nobody has used Eaves here yet, so they first say whether they are new.
  const ask = step === 'first' && !app.data.onboarded && path !== '/onboarding' && !free
  // The pages stay in place behind the PIN. Taking them away would lose the address the person was going to.
  return <Lock.Provider value={value}>
    <View style={{ flex: 1, display: pad ? 'none' : 'flex' }}>{children}</View>
    {ask ? <Redirect href="/start" /> : pad && <Pad key={step} step={step} set={set} retry={gate} />}
  </Lock.Provider>
}

function Pad({ step, set, retry }: { step: Step; set: (s: Step) => void; retry: () => void }) {
  const c = useTheme(), app = useApp(), router = useRouter(), { height } = useWindowDimensions(), small = height < 700
  const [pin, setDigits] = useState(''), [error, warn] = useState(carried), [busy, wait] = useState(false), [lost, setLost] = useState(false)
  const now = useRef({ pin: '', busy: false }); now.current.busy = busy
  const show = (p: string) => { now.current.pin = p; setDigits(p) }
  const wrong = (why: string) => { warn(why); show('') }

  async function submit(typed: string) {
    now.current.busy = true; wait(true)
    try {
      // The five sample accounts open from the first screen, without a PIN of your own.
      if (step === 'first') return typed === STARTER ? set('choose') : personaOf(typed) && canDemo ? enterDemo(typed) : wrong('The starter PIN is 0000.')
      if (step === 'choose') { if (typed === STARTER) return wrong('Pick something other than 0000.'); draft = typed; return set('confirm') }
      if (step === 'confirm') {
        if (draft !== typed) { draft = ''; carried = 'Those two were different. Choose again.'; return set('choose') }
        await setPin(typed); draft = ''
      } else {
        const last = JSON.parse(await loadItem('attempts') || '{"count":0,"until":0}') as { count: number; until: number }
        if (Date.now() < last.until) return wrong(`Wait ${Math.ceil((last.until - Date.now()) / 1000)} seconds, then try again.`)
        if (!await checkPin(typed)) {
          if (step === 'unlock' && canDemo && personaOf(typed)) return enterDemo(typed)
          const count = last.count + 1, rest = count < 5 ? 0 : Math.min(900_000, 30_000 * 2 ** (count - 5))
          await saveItem('attempts', JSON.stringify({ count, until: rest && Date.now() + rest }))
          return wrong(count < 5 ? 'Not the right PIN. Try again.' : `Too many tries. Wait ${rest < 60_000 ? 'half a minute' : `${rest / 60_000} minute${rest === 60_000 ? '' : 's'}`}.`)
        }
      }
      await saveItem('attempts', '{"count":0,"until":0}')
      if (step === 'change') return set('choose')
      stayOpen(true); set('open')
    } catch { wrong('This browser did not let Eaves save. Try again.') } finally { now.current.busy = false; wait(false) }
  }
  const press = (key: string) => {
    if (now.current.busy || ['checking', 'error'].includes(step)) return
    warn('')
    const next = key === 'Backspace' ? now.current.pin.slice(0, -1) : (now.current.pin + key).slice(0, 4)
    show(next)
    if (next.length === 4) void submit(next)
  }
  const latest = useRef(press); latest.current = press
  useEffect(() => { carried = ''; return onKeys(key => latest.current(key)) }, [])

  async function restart() {
    // In a demo, starting over only resets the demo. Nothing of the person's own is touched.
    if (demoAccount()) return app.erase()
    await app.erase(); await clearPin(); stayOpen(false); await saveItem('attempts', '{"count":0,"until":0}'); router.replace('/start'); retry()
  }
  if (step === 'checking') return <View style={{ flex: 1, backgroundColor: c.bg }} />
  const name = app.data.profile.name, side = small ? 58 : 72
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 1100, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Wordmark />
        <Button kind="plain" icon="arrow-left" label="Back" onPress={() => { if (demoAccount() && step === 'unlock') return leaveDemo(); if (app.data.onboarded && step === 'change') set('open'); else { router.replace('/start'); retry() } }} /></View>
      <View style={{ flexGrow: 1, width: '100%', maxWidth: 340, alignItems: 'center', justifyContent: 'center', gap: small ? 14 : 24 }}>
        {step === 'unlock' && <Avatar name={name || 'You'} uri={app.data.profile.avatar} animal={app.data.profile.animal} size={small ? 72 : 104} />}
        <View style={{ gap: 6, alignItems: 'center' }}><T kind="title" center>{step === 'unlock' && name ? `Welcome back, ${name}` : TITLES[step]}</T>
          <View accessibilityLiveRegion="polite" style={{ minHeight: 24 }}><T center color={error ? c.danger : c.muted}>{error || (step === 'unlock' ? demoAccount() ? `${name}’s demo PIN is ${demoAccount()}.` : 'Type your four digits.' : HINTS[step])}</T></View></View>
        {step === 'error' ? <Button kind="primary" label="Try again" onPress={retry} /> : <>
          <View accessible accessibilityLabel={`${pin.length} of 4 digits typed`} style={{ flexDirection: 'row', gap: 16, height: 22, alignItems: 'center' }}>
            {[0, 1, 2, 3].map(i => <View key={i} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: i < pin.length ? c.action : c.soft }} />)}</View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: side * 3 + 48, gap: small ? 10 : 16, columnGap: 24 }}>
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'Backspace'].map((key, i) => key ? <Pressable key={i} accessibilityRole="button" accessibilityLabel={key === 'Backspace' ? 'Delete the last digit' : key} disabled={busy} onPress={() => press(key)}
              style={({ pressed }) => ({ width: side, height: side, borderRadius: side / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: key === 'Backspace' ? 'transparent' : pressed ? c.tint : c.card })}>
              {key === 'Backspace' ? <Glyph name="delete" size={22} color={c.muted} /> : <T style={{ fontSize: 26, lineHeight: 32 }}>{key}</T>}</Pressable> : <View key={i} style={{ width: side }} />)}
          </View>
          {(step === 'unlock' || step === 'change') && (lost
            ? <View style={{ gap: 10, alignItems: 'center' }}><T kind="small" center>Nobody can recover a PIN, because it never leaves this device. Starting over removes what Eaves saved here. A CSV backup can be restored afterwards.</T>
              <View style={{ flexDirection: 'row', gap: 10 }}><Button label="Keep trying" onPress={() => setLost(false)} /><Button kind="danger" label="Start over" onPress={() => void restart()} /></View></View>
            : <Button kind="plain" label="I forgot my PIN" onPress={() => setLost(true)} />)}
        </>}
      </View>
    </ScrollView>
  </SafeAreaView>
}
/** The new PIN between typing it and typing it again. */
let draft = '', carried = ''
