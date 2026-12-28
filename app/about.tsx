import { Linking } from 'react-native'
import { Button, Screen, T } from '../src/design/ui'
import { SarvamBrand } from '../src/features/BuiltWith'

export default function About() {
  return <Screen title="About" width={760}>
    <SarvamBrand />
    <T kind="heading">The second time you hear it</T>
    <T>The first time someone calls out your stop on a crowded bus, you might catch only the name of the street. You watch the door, glance at the other passengers and hope you heard correctly.</T>
    <T>Now imagine the ride home. The same voice comes over the speaker. This time you recognise the words just before the street name. You know when to stand up.</T>
    <T>That little moment of recognition is why I built Eaves.</T>
    <T kind="heading">Hi, I’m Meryll.</T>
    <T>I signed up for the Sarvam AI Year-End Hackathon for fun and a little experience. It was my first international hackathon. Somewhere between trying out voices and figuring out how to order lunch, I kept coming back to a question. What happens to a useful phrase once you close the translator?</T>
    <T kind="heading">From the menu to the next meal</T>
    <T>Say you’re looking at a handwritten lunch menu. Scan lets you pick out a line in a photo. Listen helps you catch the words you hear at the counter. In Phrasebook, you can save a useful expression and come back to it when the queue behind you has disappeared.</T>
    <T>Practice gives you a chance to say the words yourself. Audiobook takes you inside a conversation, where two AI hosts try out a phrase, stumble a little and try again. Tap a line in the transcript and you can listen as many times as you like.</T>
    <T kind="heading">Language lives in the hands, too</T>
    <T>Sign languages have their own histories, grammar and local variations. In Signs, you can turn a hand model to see where the thumb goes, follow a demonstration and practise in a camera mirror. Hand tracking can miss a movement or a facial cue. For the finer points, learn from Deaf signers in your community.</T>
    <T kind="heading">What travels with you</T>
    <T>Built-in phrases and saved progress stay available offline. Online transcription, image reading and generated voices rely on services including Sarvam and Gemini. A noisy street or a single misplaced tone can change the meaning, so check important details with the person speaking.</T>
    <T>My favourite outcome is a small one. Next time you walk up to that counter, you already know what to say.</T>
    <Button label="Meet Meryll at Katalyst" icon="external-link" onPress={() => void Linking.openURL('https://katalyst-by-klryz.vercel.app/')} />
  </Screen>
}
