import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import { File, Paths } from 'expo-file-system'
import type { Animal } from '../core/animals'
import { animalWave } from '../core/animalAudio'

let current:AudioPlayer|undefined, serial=0
export function callOf(animal:Animal){
  const mine=++serial
  current?.remove()
  current=undefined
  void setAudioModeAsync({playsInSilentMode:true}).then(()=>{
    if(mine!==serial)return
    const file=new File(Paths.cache,'call-'+animal.id+'.wav')
    if(!file.exists)file.write(new Uint8Array(animalWave(animal)))
    const clip=current=createAudioPlayer(file.uri)
    clip.addListener('playbackStatusUpdate',state=>{
      if(state.didJustFinish && current===clip){clip.remove();current=undefined}
    })
    clip.play()
  }).catch(()=>{/* Audio output can be unavailable during a call. */})
}
