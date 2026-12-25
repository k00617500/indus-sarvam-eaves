import { useRouter } from 'expo-router'
import { Button, Screen, T } from '../src/design/ui'

export const SECTIONS: [string, string][] = [
  ['What stays on your device', 'Your profile, progress, saved phrases, recent translations, language guesses and counts of words heard. No account, ads or analytics. Profile includes backup and deletion controls.'],
  ['What leaves it', 'The hosted app sends online requests through Vercel to Sarvam. Local development can use a gateway on the same computer. Live translation sends text after a pause unless a built-in phrase matches. This includes text for translation, pronunciation and study, the words from a clip for a second opinion on its language, clips submitted for speech recognition and photos sent for AI reading, including pages sent to Sarvam Document AI. Eaves stores quota counts and short-lived hashed IP identifiers, without storing these requests. If a Sarvam language model fails, the same text or photo may be sent to Google Gemini instead. Provider processing is subject to their terms.'],
  ['Microphone', 'Used only after you tap record, with a visible timer. Listen sends the clip for processing when you stop or reach 28 seconds. Discard or leave the screen to cancel. Audio is not saved; the phone app holds the current clip in temporary storage until you leave the screen. Ask the people around you before recording them. Eaves does not identify, profile or copy voices.'],
  ['Camera and photos', 'Choosing or taking a photo in online mode sends a resized copy for recognition and translation. Select offline reading before choosing a photo to keep it in your browser. If your device has no voice for a language, your browser’s online voice may read it, and its provider receives the text. When a phone uses device speech, the phone\u2019s own voice engine does it, and some engines use the network.'],
  ['Location', 'Live GPS works on the map after you turn it on. eaves keeps the position in memory until you stop or leave, and OpenStreetMap receives the visible area in street mode. Looking up an address opens the selected coordinates on OpenStreetMap. Choosing a pin rounds it to 0.1 degrees before you attach it to a post.'],
  ['Community', 'Posts, replies, challenges and scores are public when you share them. Then your handle, post text, any translation you attach, replies, likes and score are stored on Vercel and visible to everyone using eaves. Photos, location and recordings are never sent there. A scrambled form of your network address is kept with what you share and report, for the daily limits. On reports it stays after you remove your own posts. A random secret on this device proves the handle is yours, so there is no password or email. You can remove everything you shared from the Community page.'],
  ['Posts', 'Posts and photos stay on your device until you share. Anyone who receives your post file can see and forward your text, photo and approximate pin. Deleting your copy cannot erase shared copies.'],
  ['Downloads', 'The pixel map is bundled. Street tiles load from OpenStreetMap, which sees your IP address and the area shown. The website and the sign-reading files come from the same static host as the page. Like any website, that host can see your IP address and which files you fetch.'],
  ['Limits', 'Translations and language guesses can be wrong. The built-in phrase packs have not yet been checked by native speakers.'],
  ['Policy', 'Dated 25 December 2026.'],
]

export default function Privacy() {
  const router = useRouter()
  return <Screen title="Privacy and help">
    {SECTIONS.map(([h, t]) => <T key={h}><T kind="strong">{h}. </T>{t}</T>)}
    <Button label="Back" icon="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
  </Screen>
}
