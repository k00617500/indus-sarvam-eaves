import { useRouter } from 'expo-router'
import { Button, Screen, T } from '../src/design/ui'

export const SECTIONS: [string, string][] = [
  ['What stays on your device', 'Your profile, progress, saved phrases, recent translations, recordings, voice samples, language guesses and counts of words heard. No account, ads or analytics. Profile includes backup and deletion controls.'],
  ['What leaves it', 'Recordings, photos and text you submit go through the eaves gateway on Vercel to Sarvam and to no other AI service. Live translation sends text after a pause unless a built-in phrase matches. The gateway stores call counts and short-lived scrambled network addresses, never your content.'],
  ['Microphone', 'Used only after you tap record, with a visible timer and level. Listen sends the clip to Sarvam when you stop, or after two minutes. Delete it before you stop to send nothing. The recording is then kept on this device, so you can play it again, until you delete it or clear your data. eaves keeps no copy on its server. Ask the people around you before recording them. Eaves never tries to work out who is speaking.'],
  ['Your own voice', 'Optional. If you tick the box and read the permission sentence, Eaves keeps that one recording on this device. It is both your permission and your voice sample. The check is on the words, not on who says them, so use only your own voice. When you make the voice, and again each week you use it, the recording goes to Sarvam, which writes down the words so our server can check that the permission was said. Each time you hear a translation in your voice, the recording goes to Sarvam with the text to read. Eaves keeps no copy on its server. Only record yourself. You can replace or delete your voice at any time under Your voice.'],
  ['Voice choice', 'Setup can ask how you identify, to sort the list of voices. The answer is optional, stays on this device and is never sent. The name of the voice you choose goes to Sarvam with the text to read.'],
  ['Assistant and dictation', 'What you ask goes to Sarvam, with your level, points and chosen language but not your name. The talk is not saved. Dictation sends up to 30 seconds of speech to Sarvam when you stop. Clear requests, such as opening a page, are handled on your device.'],
  ['Camera and photos', 'Choosing or taking a photo in online mode sends a resized copy for recognition and translation. Select offline reading before choosing a photo to keep it in your browser. That reader’s model files come from PaddleOCR’s own server through our site; the photo is not sent. On the Signs page the camera picture is read on this device and is never kept or sent. Only the letters you got right are saved here. If your device has no voice for a language, your browser’s online voice may read it, and its provider receives the text. When a phone uses device speech, the phone\u2019s own voice engine does it, and some engines use the network.'],
  ['Location', 'The map asks once. If you allow it, the map finds you each time you open it and stops when you leave the page. Your position stays on this device. Street maps come from OpenFreeMap, which sees your IP address and the area on screen. When you search for an address, or tap a spot on the map, the words or that spot go to OpenStreetMap to find the address. Places you save stay on this device. A pin on a post is rounded to 0.1 degrees.'],
  ['Community', 'Posts, replies, challenges and scores are public when you share them. Then your handle, animal, points, level, post text, any translation you attach, replies, likes and score are stored on Vercel and visible to everyone using eaves. Photos, location and recordings are never sent there. A scrambled form of your network address is kept with what you share and report, for the daily limits. On reports it stays after you remove your own posts. A random secret on this device proves the handle is yours, so there is no password or email. You can remove everything you shared from the Community page.'],
  ['Posts', 'Posts and photos stay on your device until you share. Anyone who receives your post file can see and forward your text, photo and approximate pin. Deleting your copy cannot erase shared copies.'],
  ['Downloads', 'The country map is bundled. The website and the sign-reading files come from the same static host as the page. Like any website, that host can see your IP address and which files you fetch.'],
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
