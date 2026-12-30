import * as Documents from 'expo-document-picker'
import * as Images from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { File } from 'expo-file-system'
import { maxUpload } from '../core/reading'
import { Button } from '../design/ui'
import { Drop } from './Drop'
import { convert } from '../providers/sarvam'

export type InputProps={
  submit:(name:string,read:(signal:AbortSignal,progress:(s:string)=>void)=>Promise<string[]>)=>void
  warn:(message:string)=>void
}
export function ReadingInput({submit,warn}:InputProps){
  async function pick(scan:boolean){
    try{
      if(scan && !(await Images.requestCameraPermissionsAsync()).granted)return warn('Allow camera access to scan.')
      const result=scan?await Images.launchCameraAsync():await Documents.getDocumentAsync({type:['text/plain','image/*']})
      if(result.canceled)return
      const file=new File(result.assets[0]!.uri)
      if(!file.size || file.size>maxUpload)return warn('Choose a file up to 25 MB.')
      submit(file.name,async signal=>{
        if(file.type==='text/plain'||/\.txt$/i.test(file.name))return [await file.text()]
        const image=await ImageManipulator.manipulate(file.uri).renderAsync()
        const ctx=ImageManipulator.manipulate(file.uri)
        if(Math.max(image.width,image.height)>1800)ctx.resize(image.width>image.height?{width:1800}:{height:1800})
        const jpg=await (await ctx.renderAsync()).saveAsync({format:SaveFormat.JPEG,compress:.7,base64:true})
        return [(await convert({mode:'Parse',input:'data:image/jpeg;base64,'+jpg.base64},signal)).text]
      })
    }catch{warn('Could not open the file.')}
  }
  return <>
    <Drop label="Upload text or photo" detail="TXT, PNG, JPG or WebP · 25 MB" pick={()=>void pick(false)} warn={warn}/>
    <Button icon="camera" label="Scan document" onPress={()=>void pick(true)}/>
  </>
}
