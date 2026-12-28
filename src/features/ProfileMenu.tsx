import { useApp } from '../state'
import { Avatar } from './Avatar'
import { useTheme } from '../design/theme'
import { Glyph } from '../design/Glyph'
import { ScrollView } from 'react-native'
import { useRouter } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Linking, Modal, Platform, Pressable, View } from 'react-native'
import { Button, Field, Row, T } from '../design/ui'
import { leaveDemo } from '../platform/account'
import { isDemo } from '../platform/demo'
import { useLock } from './DeviceLock'

export function AccountActions({ close }: { close?: () => void }) {
  const router = useRouter(), { lock } = useLock()
  const [feedback,open]=useState(false),[stars,rate]=useState(0),[comment,write]=useState(''),[failed,fail]=useState(false)
  const c=useTheme()
  const email = 'meryll.polaron@gmail.com'
  return <>
    <Button label="Send feedback" icon="mail" onPress={()=>open(true)} />
    <Modal visible={feedback} transparent animationType="fade" onRequestClose={()=>open(false)}>
      <View style={{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:'#0009'}}>
        <ScrollView keyboardShouldPersistTaps="handled" style={{width:'92%',maxWidth:430,flexGrow:0,backgroundColor:c.panel,borderRadius:24,borderWidth:1,borderColor:c.rim}} contentContainerStyle={{padding:22,gap:14}}>
          <T kind="heading">Send feedback</T>
          <T>How was your experience?</T>
          <Row>{[1,2,3,4,5].map(n=><Pressable key={n} accessibilityRole="button" accessibilityLabel={n+' stars'} accessibilityState={{selected:stars===n}} onPress={()=>rate(n)} style={{flex:1,minHeight:46,alignItems:'center',justifyContent:'center',backgroundColor:n<=stars?c.action:c.soft,borderRadius:14}}><Glyph name="star" size={24} color={n<=stars?'#111':c.ink}/></Pressable>)}</Row>
          <Field label="Comment or suggestion" multiline maxLength={1200} placeholder="What worked? What could we improve?" value={comment} onChangeText={write}/>
          <T kind="small">{failed?'Email app unavailable. You can write to '+email:'Review your message in your email app before sending.'}</T>
          <Button kind="primary" icon="mail" label="Continue to email" disabled={!stars&&!comment.trim()} onPress={()=>{
            const body=(stars?stars+' / 5 stars\\n\\n':'')+comment.trim()
            void Linking.openURL('mailto:'+email+'?subject=Eaves%20feedback&body='+encodeURIComponent(body)).catch(()=>fail(true))
          }}/>
          <Button label="Close" onPress={()=>open(false)}/>
        </ScrollView>
      </View>
    </Modal>
    <Button label="About" icon="info" onPress={() => { close?.(); router.push('/about') }} />
    {!isDemo && <Button label="Sign out" icon="log-out" onPress={() => {
      close?.()
      if (Platform.OS === 'web') leaveDemo()
      else { lock(false); router.replace('/') }
    }} />}
  </>
}

export function ProfileMenu({ children }: { children: ReactNode }) {
  const [open, set] = useState(false), router = useRouter()
  const close = () => set(false)
  const app=useApp(),c=useTheme(),p=app.data.profile
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Your profile" accessibilityState={{ expanded: open }}
      onHoverIn={() => set(true)} onPress={() => set(true)} style={{ padding: 2 }}>{children}</Pressable>
    <Modal transparent visible={open} onRequestClose={close} animationType="fade">
      <Pressable accessibilityLabel="Close" style={{ flex: 1, backgroundColor: '#0004' }} onPress={close} />
      <ScrollView style={{position:'absolute',bottom:28,left:18,width:306,maxWidth:'90%',maxHeight:'88%',backgroundColor:c.panel,borderWidth:1,borderColor:c.rim,borderRadius:20}} contentContainerStyle={{gap:8,padding:14}}>
          <Row><Avatar uri={p.avatar} animal={p.animal} name={p.name||'You'} size={48}/><View style={{flex:1}}><T kind="strong">{p.name||p.handle||'Your profile'}</T><T kind="small">Account</T></View></Row>
          <Appearance />
          <Button label="Settings" icon="settings" onPress={() => { close(); router.navigate('/app/settings') }} />
          <AccountActions close={close} />
      </ScrollView>
    </Modal>
  </>
}

export function Appearance(){
  const app=useApp(),c=useTheme()
  return <View style={{gap:6,borderTopWidth:1,borderColor:c.rim,paddingVertical:10}}>
    <T kind="small">Appearance</T>
    <Row style={{backgroundColor:c.soft,padding:4,borderRadius:14}}>
      {(['light','dark','system','sound'] as const).map((v,i)=>{
        const sound=v==='sound',on=sound?app.data.sound:app.data.theme===v
        return <Pressable key={v} accessibilityRole="button" accessibilityLabel={sound?(on?'Mute effects':'Enable effects'):v+' theme'} accessibilityState={{selected:on}} onPress={()=>app.update(d=>v==='sound'?{sound:!d.sound}:{theme:v})} style={{flex:1,borderRadius:10,alignItems:'center',justifyContent:'center',minHeight:44,backgroundColor:on?c.panel:'transparent'}}>
          <Glyph name={sound?(on?'volume-2':'volume-x'):i===0?'sun':i===1?'moon':'monitor'} color={c.ink} size={20}/>
        </Pressable>
      })}
    </Row>
  </View>
}
