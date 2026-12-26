import { View } from 'react-native'
import { animalOf } from '../core/animals'
import { T } from '../design/ui'

/** Phones built from this code show the animal's first letter; the 3D animals are drawn on the web. */
export function Portrait({ id, size }: { id: string; size: number }) {
  return <View accessibilityLabel={animalOf(id)?.name} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1B2C6B' }}><T kind="strong" color="#8FE8D0" style={{ fontSize: size * .42, lineHeight: size * .6 }}>{animalOf(id)?.name[0] ?? '?'}</T></View>
}
export function Creature({ id, size }: { id: string; size: number; call?: number; onPress?: () => void }) { return <Portrait id={id} size={size} /> }
export const usePortrait = (_?: string): string | undefined => undefined
