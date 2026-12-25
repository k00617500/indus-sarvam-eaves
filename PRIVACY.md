# Eaves privacy

**What stays on your device.** Your profile, progress, saved phrases, recent translations, language guesses and counts of words heard. There is no account, advertising or analytics. Profile includes backup and deletion controls.

**What leaves it.** When you send a recording, translate, hear a phrase or read a photo with AI, that clip, text or photo goes to the eaves gateway on Vercel, which forwards it to Sarvam. In Translate, what you type is sent each time you pause. The words from a clip are also sent for a second opinion on the language. If a Sarvam language model fails, the same text or photo may be sent to Google Gemini instead. The gateway holds the Sarvam key and stores only call counts and a scrambled form of your network address for the rate limit, never your content. Sarvam and Vercel handle the data under their own terms. There is a shared limit of 100 calls a day and 10 a minute per visitor. If no voice for a language is on your device, your browser’s own online voice may read the text, and its provider receives it.

**Microphone.** Used only after you tap record, with a visible timer. Recording stops when you stop it, leave the screen or switch away, and at 28 seconds. Audio is not saved; the phone app holds the current clip in temporary storage until you leave the screen. Ask the people around you before recording them. Eaves does not identify, profile or copy voices.

**Camera and photos.** A photo you pick for Scan is not kept. The offline reader reads it inside your browser; Read with AI sends a resized copy to Sarvam through the gateway. When eaves reads text aloud without a key on a phone, the phone’s own voice engine does it, and some engines use the network.

**Location.** Live GPS is opt-in. The web map loads pictures from CARTO, so with Live GPS on CARTO learns roughly where you are; the phone app uses bundled outlines. Position updates stop when you stop GPS, pin a position, leave the page or background the app. Only a chosen pin rounded to 0.1 degrees can be included in a post.

**Map & posts.** Posts are stored locally and excluded from profile backups. A shared post file includes the caption, timestamp, phrase, language and any photo or approximate pin you attach. Review before sharing. Recipients can forward their copies. Delete all my data clears the timeline on this device.

**Community.** Nothing is public until you tap Post or put your score on the board, or send a challenge. Then your handle, post text, any attached translation, replies, likes, score and challenges are stored on Vercel and visible to everyone. Photos, location and recordings are never sent there. A scrambled form of your network address is kept with what you share and report, for the daily limits. On reports it stays after you remove your own posts. A random secret on this device proves the handle is yours; there is no password or email. You can remove everything you shared from the Community page.

**Downloads.** Scrolling to a map, including the one on the home page, loads map pictures from CARTO (OpenStreetMap data), which then sees your IP address and the area shown. The website and the sign-reading files come from the same static host as the page. Like any website, that host can see your IP address and which files you fetch.

**Limits.** Translations and language guesses can be wrong. The built-in phrase packs have not yet been checked by native speakers.

**Policy.** Dated 25 December 2026.

