import { Button } from '../design/ui'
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
export function Drop({label,pick,disabled}:DropProps){
  return <Button label={label} icon="image" disabled={disabled} onPress={pick}/>
}
