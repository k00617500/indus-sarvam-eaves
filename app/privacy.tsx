import { useRouter } from 'expo-router'
import { Button, Screen, T } from '../src/design/ui'

export const SECTIONS: [string, string][] = [
  ['What stays on your device', 'Your profile, progress, saved phrases, recent translations, recordings, voice samples, language guesses and counts of words heard. No account, ads or analytics. Profile includes backup and deletion controls.'],
  ['What leaves it', 'Recordings, photos and text you submit go through the eaves gateway on Vercel to Sarvam, Google Gemini or both. Recordings go to both, because comparing them gives a better language guess. Photos go to Google first, or to Sarvam if Google is busy. Text goes to Sarvam for Indian languages and to Google for others, and the second is tried if the first fails. Live translation sends text after a pause unless a built-in phrase matches. The gateway stores call counts and short-lived scrambled network addresses, never your content. Google may use what is sent to the free version of Gemini to improve its products, and people there may review it, so do not submit private or sensitive recordings, photos or text.'],
  ['Microphone', 'Used only after you tap record, with a visible timer and level. Listen sends the clip to Sarvam and Google when you stop, or after two minutes. Delete it before you stop to send nothing. The recording is then kept on this device, so you can play it again, until you delete it or clear your data. eaves keeps no copy on its server. Ask the people around you before recording them. Eaves never tries to work out who is speaking.'],
  ['Your own voice', 'Optional. If you tick the box and record yourself, eaves keeps two short samples of your voice on this device. Google receives both once, checks that you agreed, and returns a key that lasts 7 days. After that, each time you hear a translation in your voice, the sample goes to Sarvam or the key goes to Google, with the text to read. eaves keeps no copy of the samples on its server. Only record yourself. You can replace or delete your voice at any time under Your voice.'],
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
