import { Pressable } from 'react-native'
import { useTheme } from '../design/theme'
import { Button, T } from '../design/ui'
import { CaptureArt } from './CaptureArt'
export interface DropProps {
  label:string
  pick:()=>void
  warn:(message:string)=>void
  file?:(f:File)=>void
  photo?:(shot:{uri:string;width:number;height:number})=>void
  detail?:string
  compact?:boolean
  disabled?:boolean
}
/** A phone has nothing to drag, so the same card opens the picker. */
export function Drop({label,pick,photo,detail,compact,disabled}:DropProps){
  const c=useTheme()
  if(compact)return <Button label={label} icon="image" disabled={disabled} onPress={pick}/>
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled:!!disabled}} disabled={disabled} onPress={pick}
    style={({pressed})=>({alignItems:'center',justifyContent:'center',gap:8,paddingVertical:28,paddingHorizontal:14,borderRadius:22,borderWidth:2,borderStyle:'dashed',borderColor:pressed?c.action:c.rim,backgroundColor:c.pane,opacity:disabled?.45:1})}>
    <CaptureArt kind={photo?'scan':'folder'}/>
    <T kind="strong" center color={c.accent} style={{fontSize:19,lineHeight:26}}>{label}</T>
    <T kind="small" center>{detail??'PNG, JPG or WebP · 15 MB maximum'}</T>
  </Pressable>
}
