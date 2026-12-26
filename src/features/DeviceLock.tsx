import { usePathname } from 'expo-router'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Glyph } from '../design/Glyph'
import { AppState, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native'
import { Button, T, Wordmark } from '../design/ui'
import { useTheme } from '../design/theme'
import { isDemo } from '../platform/demo'
import { hasPin, checkPin, setPin } from '../platform/devicePin'
import { loadItem, saveItem } from '../platform/storage'
import { useApp } from '../state'

const Lock = createContext((_change: boolean) => {})
export const useLock = () => useContext(Lock)
type Step = 'checking' | 'first' | 'unlock' | 'change' | 'choose' | 'confirm' | 'open' | 'error'
export function DeviceLock({children}: {children: ReactNode}) {
  const c = useTheme(), path = usePathname(), app = useApp()
  const [step, set] = useState<Step>('checking')
  const [pin, input] = useState(''), [error, warn] = useState(''), [busy, wait] = useState(false)
  const draft = useRef(''), away = useRef(0)
  const { height } = useWindowDimensions()
  const compact = height < 670
  const gate = () => {
    input(''); warn(''); draft.current = ''; set('checking')
    void hasPin().then(yes => set(yes ? 'unlock' : 'first'), () => set('error'))
  }
  useEffect(() => {
    if (isDemo) return
    gate()
    const sub = AppState.addEventListener('change', s => {
      if (s !== 'active') away.current = Date.now()
      else if (away.current && Date.now() - away.current > 300000) gate()
    })
    return () => sub.remove()
  }, [])
  const publicPage = path === '/' || path === '/privacy' || (path === '/onboarding' && !app.data.onboarded && step === 'first')
  if (isDemo || step === 'open' || publicPage && !['change','choose','confirm'].includes(step))
    return <Lock.Provider value={change => { if (!isDemo) { if (change) set('change'); else gate() } }}>{children}</Lock.Provider>
  const submit = async () => {
    if (busy || pin.length !== 4) return
    wait(true); warn(''); input('')
    try {
      if (step === 'first') {
        if (pin !== '0000') return warn('Use the starter PIN 0000.')
        return set('choose')
      }
      if (step === 'choose') {
        if (pin === '0000') return warn('Choose a different PIN.')
        draft.current = pin
        return set('confirm')
      }
      if (step === 'confirm') {
        if (draft.current !== pin) { draft.current = ''; set('choose'); return warn('The PINs differed. Choose again.') }
        await setPin(pin); draft.current = ''
      } else {
        const last = JSON.parse(await loadItem('attempts') || '{"count":0,"until":0}')
        if (Date.now() < last.until) return warn('Please wait ' + Math.ceil((last.until - Date.now())/1000) + ' seconds.')
        if (!await checkPin(pin)) {
          const count = last.count + 1
          await saveItem('attempts',JSON.stringify({count,until:count < 5 ? 0 : Date.now()+Math.min(900000,30000 * 2 ** (count-5))}))
          return warn(count < 5 ? 'Incorrect PIN.' : 'Too many attempts. Try again later.')
        }
      }
      await saveItem('attempts','{"count":0,"until":0}')
      set(step === 'change' ? 'choose' : 'open')
    } catch { warn('Could not access device storage. Try again in a secure browser.') }
    finally { wait(false) }
  }
  const label = step === 'unlock' ? 'Unlock' : step === 'confirm' ? 'Save PIN' : 'Continue'
  const blocked = pin.length !== 4 || busy
  const hint = { checking: '', first: 'Enter 0000 to get started', choose: 'Pick four new digits. Keep them somewhere safe.',
    confirm: 'Enter the new PIN again', change: 'Enter your current PIN first', unlock: 'Enter your four-digit PIN', error: '' }[step]
  return <SafeAreaView style={{flex:1,backgroundColor:'#030506'}}>
    <ScrollView keyboardShouldPersistTaps="always" contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',padding:20}}>
      <View style={{width:'100%',maxWidth:354,gap:compact?12:24}}>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
          <Wordmark />
          <Glyph name="lock" color={c.muted} size={18}/>
        </View>
        <View style={{backgroundColor:'#141718',paddingVertical:12,paddingHorizontal:16,borderRadius:16}}>
          <T kind="strong" center>{{checking:'Checking device…',first:'Set your device PIN',unlock:'Welcome back',change:'Change device PIN',choose:'Choose a new PIN',confirm:'Confirm your PIN',error:'Device storage unavailable'}[step]}</T>
        </View>
        {step === 'error' ? <Button label="Retry" onPress={gate} /> : step !== 'checking' && <>
          <View style={{alignItems:'center',gap:10}}>
            <View style={{height:compact?52:76,justifyContent:'center',flexDirection:'row',alignItems:'center',gap:20}}>
              {[0,1,2,3].map(i => <View key={i} style={{width:22,height:22,borderRadius:11,
                backgroundColor:i<pin.length?c.ink:'#262A2C',borderWidth:2,borderColor:i===pin.length?c.action:'transparent'}} />)}
              <TextInput key={step} accessibilityLabel="Four-digit PIN" accessibilityValue={{text:pin.length+' of 4 digits entered'}} autoFocus inputMode="none" showSoftInputOnFocus={false}
                secureTextEntry autoComplete="off" maxLength={4} value={pin} editable={!busy} caretHidden submitBehavior="submit"
                style={{position:'absolute',width:'100%',height:'100%',opacity:0}} onChangeText={s=>input(s.replace(/\D/g,''))}
                onSubmitEditing={()=>void submit()} />
            </View>
            <View accessibilityLiveRegion="polite"><T kind="small" center color={error?c.danger:c.muted}>{error||hint}</T></View>
          </View>
          <View style={{flexDirection:'row',flexWrap:'wrap'}}>
            {['1','2','3','4','5','6','7','8','9','Clear','0','Backspace'].map(key=>
              <Pressable key={key} accessibilityRole="button" accessibilityLabel={key}
                disabled={busy || (key.length>1 ? !pin.length : pin.length===4)}
                onPress={()=>{warn(''); input(s=>key==='Clear'?'':key==='Backspace'?s.slice(0,-1):(s+key).slice(0,4))}}
                style={({pressed})=>({width:'33.333%',height:compact?50:64,borderRadius:28,backgroundColor:pressed?'#262A2C':'transparent',justifyContent:'center',alignItems:'center'})}>
                {key==='Backspace'?<Glyph name="delete" color={c.ink} size={21}/>:<T kind="strong" color={key==='Clear'?c.muted:c.ink} style={{fontSize:key==='Clear'?14:24,lineHeight:30}}>{key}</T>}
              </Pressable>)}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={blocked} accessibilityState={{disabled:blocked}}
            onPress={()=>void submit()} style={({pressed})=>({height:52,borderRadius:26,justifyContent:'center',backgroundColor:blocked?'#343738':pressed?c.accent:c.action})}>
            <T center kind="strong" color={blocked?'#C3C6C7':c.onAccent}>{label}</T>
          </Pressable>
          {step==='choose' && <T kind="small" center>This PIN locks Eaves on this device. It does not encrypt your data. There is no online recovery.</T>}
        </>}
      </View>
    </ScrollView>
  </SafeAreaView>
}
