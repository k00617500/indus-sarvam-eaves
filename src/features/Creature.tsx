import { callOf } from '../platform/calls'
import { useApp } from '../state'
import { Pressable as PetButton } from 'react-native'
import { View } from 'react-native'
import { animalOf } from '../core/animals'
import { T } from '../design/ui'

const animals = {bird:'🐦',owl:'🦉',parrot:'🦜',beast:'🐺',elephant:'🐘',primate:'🐒',bat:'🦇',whale:'🐋',dolphin:'🐬',seal:'🦭',penguin:'🐧',otter:'🦦',rodent:'🐿️',panda:'🐼',koala:'🐨'}
export function Portrait({ id, size }: { id: string; size: number }) {
  return <View accessibilityLabel={animalOf(id)?.name} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1B2C6B' }}><T kind="strong" color="#8FE8D0" style={{ fontSize: size * .42, lineHeight: size * .6 }}>{id === 'tiger' ? '🐯' : animals[animalOf(id)?.body??'bird']}</T></View>
}
export function Creature({ id, size, onPress }: { id: string; size: number; call?: number; onPress?: () => void }) {
  const app=useApp()
  return <PetButton accessibilityRole="button" accessibilityLabel="Play animal call" onPress={()=>{if(onPress)onPress();else if(app?.data.sound && animalOf(id))callOf(animalOf(id)!)}}><Portrait id={id} size={size} /></PetButton> }
export const usePortrait = (_?: string): string | undefined => undefined
export const portrait = async (_: string) => ''
