import { Image } from 'react-native'
import { FIRST_ANIMAL, isAnimal } from '../core/animals'
import { Portrait } from './Creature'

/** The person's photo, then their animal, and a myna until they choose one. */
export function Avatar({ uri, animal, name, size = 40 }: { uri?: string; animal?: string; name: string; size?: number }) {
  if (uri) return <Image source={{ uri }} accessibilityLabel={`Photo of ${name}`} style={{ width: size, height: size, borderRadius: size / 2 }} />
  return <Portrait id={animal && isAnimal(animal) ? animal : FIRST_ANIMAL} size={size} />
}
