import { Image, Platform, View } from 'react-native'
import regions from '../core/regions.json'
import { Glyph } from './Glyph'

/** A flag by the language it stands for, or by the country itself. */
export function Flag({code='',region=regions[code.split('-')[0] as keyof typeof regions]}:{code?:string;region?:string}){
  if(!region||(Platform.OS!=='web'&&!require('./flagArtwork').artwork[region]))return <Glyph name="globe" size={20} color="#858694"/>
  const source=Platform.OS==='web'
    ? {uri:(process.env.EXPO_BASE_URL||'')+'/flags/'+region+'.svg'}
    : require('./flagArtwork').artwork[region]
  return <View accessible={false} style={{width:24,height:24,flexShrink:0,borderRadius:12,overflow:'hidden',backgroundColor:'#282833'}}>
    <Image accessible={false} source={source} resizeMode="cover" style={{width:24,height:24}}/>
    <View style={{position:'absolute',inset:0,borderRadius:12,borderWidth:1,borderColor:'#99999966'}}/>
  </View>
}
