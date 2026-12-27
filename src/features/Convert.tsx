import { Linking } from 'react-native'
import { Button } from '../design/ui'

export function Convert() {
  return <Button label="Open Convert in your browser" onPress={() => void Linking.openURL('https://eaves-main.vercel.app/app/convert')} />
}
