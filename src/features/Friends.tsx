import { useState } from 'react'
import { View } from 'react-native'
import type { Action, FeedView } from '../../worker/social'
import { PACKS, PHRASES } from '../content/phrases'
import { LANGUAGES } from '../core/places'
import { FIRST_ANIMAL } from '../core/animals'
import { Button, Card, Field, Row, T } from '../design/ui'
import { useTheme } from '../design/theme'
import { useApp } from '../state'
import { Avatar } from './Avatar'
import { Creature } from './Creature'
import { Round } from './Challenges'

type Props = {feed?:FeedView; busy:boolean; send:(action:Action, done?:string)=>Promise<boolean>}
export function Friends({feed,busy,send,refresh}:Props & {refresh:()=>void}) {
  const [to,choose] = useState(''), [open,show] = useState(''), [text,write] = useState('')
  const c = useTheme()
  const thread = feed?.contacts?.find(x=>x.by===open && x.accepted)
  const action = (type:string,by:string) => void send({type,to:by},'Updated.')
  return <>
    <Card>
      <Row style={{justifyContent:'space-between'}}><T kind="heading">Friends</T><Button icon="refresh-cw" label="Refresh" onPress={refresh} /></Row>
      <T kind="small">Use a nickname. Only accepted friends can message you. Text is stored on Vercel and is accessible to the operator. Avoid private details. Refresh for new messages.</T>
      <Field label="Friend’s handle" value={to} onChangeText={choose} placeholder="@name" maxLength={25} />
      <Row><Button label="Send request" kind="primary" disabled={busy||!to.trim()} onPress={()=>void send({type:'invite',to},'Request sent.').then(ok=>{if(ok)choose('')})} />
      <Button label="Save my handle" disabled={busy} onPress={()=>void send({type:'register'},'Handle saved.')} /></Row>
    </Card>
    {thread && <Card>
      <T kind="heading">@{thread.by}</T>
      <T kind="small">Up to 50 messages from the last 30 days. Reporting sends the message for review and blocks the sender.</T>
      {thread.messages.map(m=><View key={m.id} style={{alignSelf:m.mine?'flex-end':'flex-start',maxWidth:'90%',backgroundColor:m.mine?c.tint:c.soft,padding:12,borderRadius:14,gap:5}}>
        <T>{m.text}</T><T kind="small">{new Date(m.at).toLocaleString()}</T>
        {!m.mine && <Button label="Report and block" icon="flag" disabled={busy} onPress={()=>void send({type:'flag-message',id:m.id,to:thread.by},'Message reported and sender blocked.')} />}
      </View>)}
      <Field label="Message" value={text} onChangeText={write} maxLength={300} multiline />
      <Row><Button label="Send" kind="primary" disabled={busy||!text.trim()} onPress={()=>void send({type:'message',to:thread.by,text}).then(ok=>{if(ok)write('')})} />
      <Button label="Close chat" onPress={()=>{show(''); write('')}} /></Row>
    </Card>}
    {feed?.contacts?.map(x=><Card key={x.by}>
      <Row><Avatar animal={x.face} name={x.by} /><T kind="strong">@{x.by}</T><T kind="small">{x.accepted?'Friend':x.incoming?'Wants to connect':'Request sent'}</T></Row>
      <Row>
        {x.accepted ? <Button label="Message" icon="message-circle" onPress={()=>{show(x.by);write('');refresh()}} /> : x.incoming && <Button label="Accept" disabled={busy} onPress={()=>action('accept',x.by)} />}
        <Button label={x.accepted?'Remove friend':x.incoming?'Decline':'Cancel request'} disabled={busy} onPress={()=>action('disconnect',x.by)} />
        <Button label="Block" disabled={busy} onPress={()=>action('block',x.by)} />
      </Row>
    </Card>)}
    {feed?.blocked?.map(x=><Button key={x} label={'Unblock @'+x} disabled={busy} onPress={()=>action('unblock',x)} />)}
  </>
}

export function Daily({feed,busy,send}:Props) {
  const app=useApp(), [play,start]=useState(false)
  const [day]=useState(()=>Math.floor(Date.now()/86400000))
  const key='daily-'+day
  const result=app.data.days[new Date(day*86400000).toISOString().slice(0,10)]
  const score=result?.done.includes(key)?result.best:undefined
  const lang=app.lang!=='en' && PHRASES.filter(app.said).length>=5?app.lang:'hi-IN'
  const pack=PHRASES.filter(p=>PACKS[lang]?.[p.id]??app.data.book[lang+":"+p.id])
  const ids=Array.from({length:5},(_,i)=>pack[(day*5+i)%pack.length]!.id)
  if(play) return <Round lang={lang} ids={ids} onDone={value=>{
    const date=new Date(day*86400000).toISOString().slice(0,10)
    app.update(d=>{const today=d.days[date]??{xp:0,done:[]}
      return {days:{...d.days,[date]:{...today,done:[...today.done,key],best:value}}}})
    start(false)
  }} />
  return <Card>
    <Row><Creature id={app.data.profile.animal??FIRST_ANIMAL} size={92} call={score===undefined?0:1} />
      <View style={{flex:1,minWidth:140,gap:6}}><T kind="heading">Daily five</T>
        <T>{LANGUAGES[lang]} · {score===undefined?'Five phrases':score+' of 5 right'}</T>
      </View>
    </Row>
    {score===undefined ? <Button label="Start daily challenge" kind="primary" icon="play" onPress={()=>start(true)} /> : !feed?.entered && <Button label="Share score in weekly cup" kind="primary" disabled={busy} onPress={()=>void send({type:'daily',score,id:String(day)},'Score shared.')} />}
    <T kind="strong">Weekly cup</T>
    <T kind="small">One score a day, Monday through Sunday UTC. Sharing your handle, animal and score is optional. Scores are self-reported.</T>
    {feed?.cup?.slice(0,10).map((s,i)=><Row key={s.by}><T>{i+1}</T><Avatar animal={s.face} name={s.by} size={34}/><T style={{flex:1}}>@{s.by}</T><T>{s.score} / 35</T></Row>)}
  </Card>
}
