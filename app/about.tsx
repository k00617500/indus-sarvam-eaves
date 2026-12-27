import { Linking } from 'react-native'
import { Button, Screen, T } from '../src/design/ui'
import { SarvamBrand } from '../src/features/BuiltWith'

export default function About() {
  return <Screen title="About" width={760}>
    <SarvamBrand />
    <T kind="heading">Hi, I’m Meryll.</T>
    <T>I entered the Sarvam AI Year-End Hackathon for funsies and a little experience. My first international hackathon! Somewhere between trying out voices and figuring out how to order lunch, I built Eaves.</T>
    <T>The idea is simple. Hear a phrase on the bus or spot one on a menu? Catch it, find out what it means, then practise it until you can say it yourself.</T>
    <Button label="Meet Meryll at Katalyst" icon="external-link" onPress={() => void Linking.openURL('https://katalyst-by-klryz.vercel.app/')} />
  </Screen>
}
