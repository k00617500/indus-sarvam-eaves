import { Drop } from './Drop'
import * as Picker from 'expo-image-picker'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useEffect, useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { animalOf, ANIMALS, regionOf, REGIONS } from '../core/animals'
import { useTheme } from '../design/theme'
import { ScrollStrip } from '../design/ScrollStrip'
import { Button, Note, Row, T } from '../design/ui'
import { callOf } from '../platform/calls'
import { useApp } from '../state'
import { Creature, Portrait } from './Creature'
import { Cropper, type Crop } from './Cropper'

const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '' } catch { return '' } }

/** A photo, or a 3D animal from the person's part of the world. Choosing an animal plays its call. */
export function ProfilePhoto({ big = 230 }: { big?: number }) {
  const app = useApp()
  const c = useTheme()
  const { avatar, animal, place } = app.data.profile
  const [region, setRegion] = useState(() => animalOf(animal)?.region ?? regionOf(place, zone()))
  const [error, setError] = useState('')
  const [call, setCall] = useState(0)
  const set = (patch: { avatar?: string; animal?: string }) => app.update(d => ({ profile: { ...d.profile, ...patch } }))
  const here = ANIMALS.filter(a => a.region === region), now = animalOf(animal) ?? here[0]!
  // Nobody starts with a blank face. The first animal of the region is theirs until they choose.
  useEffect(() => { if (!animal && !avatar) set({ animal: here[0]!.id }) }, [])
  const speak = (a = now) => { if(app.data.sound)callOf(a); setCall(n => n + 1) }
  /** The picked photo, waiting to be moved and cropped. */
  const [picked, setPicked] = useState<{ uri: string; width: number; height: number }>()
  async function choose() {
    setError('')
    try {
      const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], exif: false })
      if (result.canceled) return
      const a = result.assets[0]!
      const size = a.width && a.height ? a : await new Promise<{ width: number; height: number }>((ok, no) => Image.getSize(a.uri, (width, height) => ok({ width, height }), no))
      setPicked({ uri: a.uri, width: size.width, height: size.height })
    } catch { setError('Could not use that photo. Try another one.') }
  }
  async function cut(crop: Crop) {
    const uri = picked!.uri
    setPicked(undefined)
    try {
      const context = ImageManipulator.manipulate(uri)
      context.crop(crop).resize({ width: 320 })
      const out = await (await context.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true })
      if (!out.base64) throw Error()
      set({ avatar: 'data:image/jpeg;base64,' + out.base64 })
    } catch { setError('Could not use that photo. Try another one.') }
  }
  return <View style={{ gap: 14 }}>
    <View style={{ alignItems: 'center', gap: 6 }}>
      {avatar ? <Image source={{ uri: avatar }} accessibilityLabel="Your photo" style={{ width: big * .8, height: big * .8, borderRadius: big * .4, margin: big * .1 }} /> : <Creature id={now.id} size={big} call={call} onPress={() => speak()} />}
      <View accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}><T kind="heading">{avatar ? 'Your photo' : now.name}</T><T kind="small" center>{avatar ? 'It stays on this device.' : now.fact}</T></View>
      <Row style={{ justifyContent: 'center' }}>
        {!avatar && <Button icon="volume-2" label={app.data.sound?"Hear its call":"Enable animal sounds"} onPress={() => {if(!app.data.sound){app.update(()=>({sound:true}));callOf(now)}else speak()}} />}
        <Drop label={avatar ? 'Change photo' : 'Use my photo'} pick={()=>void choose()} photo={setPicked} warn={setError} compact />
        {avatar && <Button label="Use an animal" onPress={() => set({ avatar: undefined })} />}
      </Row>
    </View>
    {!avatar && <>
      <ScrollStrip label="continents" selected={REGIONS.indexOf(region)}>{REGIONS.map(r => <Button key={r} label={r} selected={r === region} onPress={() => { setRegion(r); set({ animal: ANIMALS.find(a => a.region === r)!.id }) }} />)}</ScrollStrip>
      <ScrollStrip key={region} label="animals" selected={here.indexOf(now)}>{here.map(a => { const on = a.id === now.id; return <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name} accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => { set({ animal: a.id }); speak(a) }}
        style={{ width: 116, alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? c.action : c.rim, backgroundColor: on ? c.tint : c.pane }}>
        <Portrait id={a.id} size={66} /><T kind="small" center lines={2} color={on ? c.ink : c.muted} style={{ fontSize: 13, lineHeight: 17, minHeight: 34 }}>{a.name}</T></Pressable> })}</ScrollStrip>
    </>}
    <Note text={error} bad />
    {picked && <Cropper {...picked} onDone={c => void cut(c)} onCancel={() => setPicked(undefined)} />}
  </View>
}
