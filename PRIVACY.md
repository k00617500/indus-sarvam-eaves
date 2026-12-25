# Eaves privacy

**What stays on your device.** Your profile, progress, saved phrases, recent translations, language guesses and counts of words heard. There is no account, advertising or analytics. Profile includes backup and deletion controls.

**What leaves it.** Live translation sends text after a pause unless it matches a built-in phrase. Local development can use a server on your computer. In the hosted app, when you send a recording, translate, hear a phrase or read a photo with AI, that clip, text or photo goes to the eaves gateway on Vercel, which forwards it to Sarvam. The words from a clip are also sent for a second opinion on the language. If a Sarvam language model fails, the same text or photo may be sent to Google Gemini instead. The gateway holds the Sarvam key and stores only call counts and a scrambled form of your network address for the rate limit, never your content. Sarvam and Vercel handle the data under their own terms. There is a shared limit of 100 calls a day and 10 a minute per visitor. If no voice for a language is on your device, your browser’s own online voice may read the text, and its provider receives it.

**Microphone.** Used only after you tap record, with a visible timer. Listen sends a clip automatically when you stop or reach 28 seconds. Discard or leave the screen to cancel. Audio is not saved; the phone app holds the current clip in temporary storage until you leave the screen. Ask the people around you before recording them. Eaves does not identify, profile or copy voices.

**Camera and photos.** A photo you pick for Scan is not kept. Choosing a photo in online mode starts reading and translating it immediately. Select the offline reader before choosing a photo to keep it on the device. When eaves reads text aloud without a key on a phone, the phone’s own voice engine does it, and some engines use the network.

**Location.** Live GPS is opt-in. Street tiles reveal the area shown to OpenStreetMap. Looking up an address opens the selected coordinates on that site. Journal pins are rounded to 0.1 degrees.

**Journal.** Posts are stored locally and excluded from profile backups. A shared post file includes the caption, timestamp, phrase, language and any photo or approximate pin you attach. Review before sharing. Recipients can forward their copies. Delete all my data clears the timeline on this device.

**Community.** Sharing a post, reply, challenge or score makes it public. Then your handle, post text, any attached translation, replies, likes and score are stored on Vercel and visible to everyone. Photos, location and recordings are never sent there. A scrambled form of your network address is kept with what you share and report, for the daily limits. On reports it stays after you remove your own posts. A random secret on this device proves the handle is yours; there is no password or email. You can remove everything you shared from the Community page.

**Downloads.** The pixel map is bundled. OpenStreetMap sees your IP address and the area shown when you use street tiles. The website and the sign-reading files come from the same static host as the page. Like any website, that host can see your IP address and which files you fetch.

**Limits.** Translations and language guesses can be wrong. The built-in phrase packs have not yet been checked by native speakers.

**Policy.** Dated 25 December 2026.

