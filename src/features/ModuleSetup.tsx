import { createContext, useContext, useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { Button, Card, Row, Screen, T } from '../design/ui'
import { LANGUAGES } from '../core/places'
import { useApp } from '../state'
import { isDemo } from '../platform/demo'
import { Avatar } from './Avatar'
const options = {
  learnSetup: ['Learn', 'How do you want to practise?', [['cards','Flashcards'],['recall','Say it'],['choose','Understand'],['match','Match']], 'Where should we start?', [['recommended','Suggest a topic'],['greet','Greetings']]],
  translateSetup: ['Translate','What should replies default to?', [['learn','My learning language'],['english','English']], 'What should I show?', [['script','Translation'],['both','Include pronunciation when available']]],
  mapSetup: ['Maps','Which CARTO map do you prefer?', [['dark','Dark Matter'],['light','Positron · light']], 'Which pins should appear first?', [['all','All places'],['cities','Cities'],['spots','My saved pins']]],
} as const
const Edit=createContext(()=>{})
export function Preferences(){
  const edit=useContext(Edit)
  return isDemo ? null : <Row style={{justifyContent:'flex-end'}}><Button kind="plain" icon="sliders" label="Customize" onPress={edit} /></Row>
}
export function ModuleSetup({name,children}:{name:keyof typeof options; children:ReactNode}) {
  const app=useApp(), profile=app.data.profile, prior=profile[name]
  const [editing,edit]=useState(false)
  const [title,q1,list1,q2,list2]=options[name]
  const [a,pick]=useState<string>(prior?Object.values(prior)[0]:list1[0][0])
  const [b,choose]=useState<string>(prior?Object.values(prior)[1]:list2[0][0])
  if(isDemo || prior && !editing) return <Edit.Provider value={()=>edit(true)}>{children}</Edit.Provider>
  const save=(first:string,second:string)=>{
    const pref=name==='mapSetup'?{style:first,show:second}:name==='learnSetup'?{mode:first,start:second}:{direction:first,sound:second}
    app.update(d=>({profile:{...d.profile,[name]:pref}}))
    edit(false)
  }
  return <Screen title={title} width={640}>
    <Card>
      <Row><Avatar animal={profile.animal} name="Your guide" size={68}/><View style={{flex:1}}><T kind="heading">Make it yours</T><T kind="small">Learning {LANGUAGES[app.lang]} · Change these anytime</T></View></Row>
      <T kind="strong">{q1}</T>
      <Row>{list1.map(([key,label])=><Button key={key} label={label} selected={a===key} onPress={()=>pick(key)} />)}</Row>
      <T kind="strong">{q2}</T>
      <Row>{list2.map(([key,label])=><Button key={key} label={label} selected={b===key} onPress={()=>choose(key)} />)}</Row>
      {name==='translateSetup' && b==='both' && <T kind="small">Pronunciation can send the translation to Sarvam for an extra request.</T>}
      <Row><Button label="Save and continue" kind="primary" icon="arrow-right" onPress={()=>save(a,b)} />
        <Button label={prior?'Cancel':'Use defaults'} onPress={()=>prior?edit(false):save(list1[0][0],list2[0][0])} /></Row>
    </Card>
  </Screen>
}
