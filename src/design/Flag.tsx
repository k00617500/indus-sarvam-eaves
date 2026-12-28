import { Image, Platform, Text } from 'react-native'
import regions from '../core/regions.json'

export function Flag({code}:{code:string}){
  const region=regions[code.split('-')[0] as keyof typeof regions]
  if(!region)return null
  if(Platform.OS==='web')return <Image accessible={false} source={{uri:(process.env.EXPO_BASE_URL||'')+'/flags/'+region+'.svg'}} style={{width:22,height:16,borderRadius:3}}/>
  return <Text accessible={false}>{Array.from(region,c=>String.fromCodePoint(127462+c.charCodeAt(0)-97)).join('')}</Text>
}
