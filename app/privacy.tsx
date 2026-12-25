import { useRouter } from 'expo-router'
import { Button, Screen, T } from '../src/design/ui'

export const SECTIONS: [string, string][] = [
  ['What stays on your device', 'Your profile, progress, saved phrases, recent translations, language guesses and counts of words heard. There is no account, server, advertising or analytics. You can export or delete all of it under Settings.'],
  ['What leaves it', 'Only if you add your own Sarvam key: recordings and text you ask to translate, explain or speak are sent from your device to Sarvam (api.sarvam.ai) and billed to your Sarvam account. Sarvam handles that data under its own terms. Without a key, eaves sends nothing you say or type anywhere.'],
  ['Microphone', 'Used only after you tap record, with a visible timer. Recording stops when you stop it, leave the screen or switch away, and at 28 seconds. Audio is not saved; the phone app holds the current clip in temporary storage until you leave the screen. Ask the people around you before recording them. Eaves does not identify, profile or copy voices.'],
  ['Camera and photos', 'A photo you pick for Scan is read inside your browser and not kept or uploaded. When eaves reads text aloud without a key on a phone, the phone\u2019s own voice engine does it, and some engines use the network.'],
  ['Location', 'Asked only when you tap Use my location. It is turned into the nearest city on the list and the coordinates are thrown away.'],
  ['Downloads', 'The website and the sign-reading files come from the same static host as the page. Like any website, that host can see your IP address and which files you fetch.'],
  ['Corrections', 'When you correct a detected language, eaves remembers the mix-up on your device, and sends the transcript to Sarvam once more to pick words in the right language.'],
  ['Limits', 'Translations and language guesses can be wrong. The built-in phrase packs have not yet been checked by native speakers. For emergencies in India, call 112.'],
  ['Policy', 'Dated 25 December 2026. Contact: to be added by the project owner before public release.'],
]

export default function Privacy() {
  const router = useRouter()
  return <Screen eyebrow="Plain words" title="Privacy and help">
    {SECTIONS.map(([h, t]) => <T key={h}><T kind="strong">{h}. </T>{t}</T>)}
    <Button label="Back" icon="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
  </Screen>
}
