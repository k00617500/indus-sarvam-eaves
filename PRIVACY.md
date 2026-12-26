# Eaves privacy

**What stays on your device.** Your profile, progress, saved phrases, recent translations, recordings, voice samples, language guesses and counts of words heard. Practice needs no sign-up. Community uses a device identity. The PIN guards access in the app. Device storage and CSV backups are unencrypted. Backups omit the PIN and the credential for the community handle. Profile includes backup and deletion controls.

**What leaves it.** Live translation sends text after a pause unless it matches a built-in phrase. Local development defaults to the hosted gateway and can opt into a local helper. In the hosted app, when you send a recording, translate, hear a phrase or read a photo with AI, that clip, text or photo goes to the eaves gateway on Vercel, which forwards it to Sarvam. For missing lessons, the gateway asks Google Gemini to translate only preset phrases into the selected language. It can use Sarvam if Gemini fails. The gateway holds the keys and stores only call counts and a scrambled form of your network address for the rate limit, never your content. Sarvam and Vercel handle the data under their own terms. There is a shared limit of 100 calls a day and 10 a minute per visitor. If no voice for a language is on your device, your browser’s own online voice may read the text, and its provider receives it.

**Microphone.** Used only after you tap record, with a visible timer and level. Listen sends the clip to Sarvam when you stop, or after two minutes. Delete it before you stop to send nothing. The recording is then kept on this device, so you can play it again, until you delete it or clear your data. eaves keeps no copy on its server. Ask the people around you before recording them. Eaves never tries to work out who is speaking.

**Your own voice.** Optional. If you tick the box and read the permission sentence, Eaves keeps that one recording on this device. It is both your permission and your voice sample. The check is on the words, not on who says them, so use only your own voice. When you make the voice, and again each week you use it, the recording goes to Sarvam, which writes down the words so our server can check that the permission was said. Each time you hear a translation in your voice, the recording goes to Sarvam with the text to read. Eaves keeps no copy on its server. Only record yourself. You can replace or delete your voice at any time under Your voice.

**Voice choice.** Setup can ask how you identify, to sort the list of voices. The answer is optional, stays on this device and is never sent. The name of the voice you choose goes to Sarvam with the text to read.

**Assistant and dictation.** What you ask goes to Sarvam, with your level, points and chosen language but not your name. The talk is not saved. Dictation sends up to 30 seconds of speech to Sarvam when you stop. Clear requests, such as opening a page, are handled on your device.

**Camera and photos.** A photo you pick for Scan is not kept. Choosing a photo in online mode starts reading and translating it immediately. Select the offline reader before choosing a photo to keep it on the device. The offline reader’s model files come from PaddleOCR’s own server through our site; the photo is not sent. On the Signs page the camera picture is read on the device, frame by frame, and is never kept or sent. Only the letters you got right are saved, on this device. When eaves reads text aloud without a key on a phone, the phone’s own voice engine does it, and some engines use the network.

**Location.** The map asks once. If you allow it, the map finds you each time you open it and stops when you leave the page. Your position stays on this device. Street maps come from CARTO via Vercel. Vercel receives your IP address and the requested area. CARTO receives the tile coordinates. When you search for an address, or tap a spot on the map, the words or that spot go to OpenStreetMap to find the address. Places you save stay on this device. The country map needs no connection. Journal pins are rounded to 0.1 degrees.

**Journal.** Posts are stored locally and excluded from profile backups. A shared post file includes the caption, timestamp, phrase, language and any photo or approximate pin you attach. Review before sharing. Recipients can forward their copies. Delete all my data clears the timeline on this device.

**Community.** Sharing a post, reply, challenge or score makes it public. Then your handle, animal, points, level, post text, any attached translation, replies, likes and score are stored on Vercel and visible to everyone. Photos, location and recordings are never sent there. A scrambled form of your network address is kept with what you share and report, for the daily limits. On reports it stays after you remove your own posts. A random secret on this device proves the handle is yours; there is no password or email. You can remove everything you shared from the Community page.

**Downloads.** The country map is bundled. The website and the sign-reading files come from the same static host as the page. Like any website, that host can see your IP address and which files you fetch.

**Limits.** Translations and language guesses can be wrong. The built-in phrase packs have not yet been checked by native speakers.

**Policy.** Dated 25 December 2026.


**Friends and messages.** Only accepted friends can message each other. The service stores messages on Vercel and restricts the conversation to the participants in the app. Storage is accessible to the operator. Messages are not end-to-end encrypted. The most recent 50 messages per conversation are visible for up to 30 days. Blocking or disconnecting clears the conversation. Reports keep a separate copy of the reported message for review. Expired records are cleared on subsequent writes. Filters can miss harmful language. Do not share sensitive details. Sharing a weekly cup score is optional and public.
