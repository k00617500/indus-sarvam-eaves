import { useEffect, useState } from 'react'
import { Linking } from 'react-native'
import { useRouter } from 'expo-router'
import { Button, Card, Field, Row, Screen, T } from '../../src/design/ui'
import { PinMap } from '../../src/features/PinMap'
import { preparePost, readPost, type Post } from '../../src/core/posts'
import { countryAt, type Point } from '../../src/core/map'
import { loadPosts } from '../../src/platform/storage'
import { CITIES } from '../../src/motion/geo'

export default function Maps() {
  const router = useRouter()
  const [pin,setPin] = useState<Point>()
  const [version,reset] = useState(0)
  const [query,search] = useState('')
  const [saved,setSaved] = useState<Post[]>([])
  const [error,setError] = useState('')
  useEffect(()=>{void loadPosts().then(raw=>{
    const rows = JSON.parse(raw || '[]') as unknown[]
    setSaved(rows.map(readPost).filter((p):p is Post=>!!p?.pin))
  }).catch(()=>setError('Could not load saved pins.'))},[])
  function focus(point: Point){setPin(point); reset(v=>v+1);search('')}
  const cities = [...CITIES, ['Delhi',77.21,28.61],['Chennai',80.27,13.08],['London',-.13,51.51],['Mumbai',72.88,19.08],['Chandigarh',76.78,30.74]] as typeof CITIES
  const markers = [...saved.flatMap(p=>p.pin ? [{...p.pin,label:(p.caption||p.phrase).slice(0,26),saved:true}] : []),...cities.map(([label,lon,lat])=>({label,lon,lat,saved:false}))]
  return <Screen title="Maps" width={1080}>
    <Card>
      <T kind="small">Select a city for street detail, or tap anywhere to mark a place. Pins stay on your device.</T>
      <PinMap key={version} places={markers} pin={pin} onPin={setPin}/>
      {pin && <Row>
        <Button icon="edit-3" kind="primary" label="Add to journal" onPress={()=>{preparePost('', '', pin);router.push('/app/journal')}}/>
        <Button icon="external-link" label="Look up address on OpenStreetMap" onPress={()=>void Linking.openURL('https://www.openstreetmap.org/search?query='+encodeURIComponent(pin.lat.toFixed(5)+', '+pin.lon.toFixed(5)))}/>
      </Row>}
    </Card>
    <Card>
      <Field label="Find a city or saved pin" value={query} onChangeText={search} placeholder="Manila, Tokyo, Delhi…"/>
      {query && !markers.some(p=>p.label.toLowerCase().includes(query.toLowerCase())) && <Button label="Search this address on OpenStreetMap" icon="external-link" onPress={()=>void Linking.openURL('https://www.openstreetmap.org/search?query='+encodeURIComponent(query))}/>}
      <Row>{cities.filter(([n])=>n.toLowerCase().includes(query.trim().toLowerCase())).map(([n,lon,lat])=><Button key={n} label={n} onPress={()=>focus({lon,lat})}/>)}</Row>
      <T kind="heading">Saved pins</T>
      {saved.filter(p=>(p.caption+p.phrase+countryAt(p.pin!)).toLowerCase().includes(query.toLowerCase())).map(p=><Button key={p.at} icon="map-pin" label={(p.caption||p.phrase).slice(0,54)} onPress={()=>focus(p.pin!)}/>)}
      {!saved.length && <T kind="small">{error || 'Save a journal entry with a pin to find it here.'}</T>}
    </Card>
  </Screen>
}
