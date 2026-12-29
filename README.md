<div align="center">

# eaves.

### Hear it. Understand it. Speak it.

A language companion for conversations, travel and everyday practice around the world.<br>
One React Native codebase for web, Android and iOS. Start practising without an online account or your own key.

![Expo](https://img.shields.io/badge/Expo-58-000020?logo=expo)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-B5CEFF)
[![Android APK](https://github.com/k00617500/indus-sarvam-eaves/actions/workflows/android.yml/badge.svg)](https://github.com/k00617500/indus-sarvam-eaves/actions/workflows/android.yml)

[Tour](#tour) · [Try it](#try-it) · [Features](#features) · [How it works](#how-it-works) · [Privacy](#privacy) · [Status](#status)


</div>

Entry for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), **Open Initiative** track.

Eaves uses a dark appearance throughout. The profile menu is compact, and sound effects can be switched off independently. The offline market phrase “How can I pay?” is available in the built-in language packs.

To help learners focus, a profile has at most four focus languages. To add another, finish level 50 in all four, or explicitly confirm deletion of one language's learning progress. The confirmation explains what is removed and what remains; saved phrases and translations are retained.

The fallback speech service sends the requested text directly to the voice model, without prepending spoken instructions. Previously cached speech is bypassed so old recordings can be regenerated.

Speech loading reuses an identical request already in progress and falls back sooner when the online voice is slow. Read Aloud prepares the next passage during playback; Read Aloud and audiobook loading can be cancelled. A device voice is used as a fallback when one is available.

When preparing new practice examples, Eaves can try Sarvam if Gemini fails, subject to the shared request limit. If both services fail, the current practice remains available.

**Try it:** five demo accounts. Type a PIN on the lock screen, or tap a name on [the start page](https://eaves-main.vercel.app/start). Each has its own month of progress, phrasebook, history, map places, posts, chats, challenges and scores. The people are invented, their data is kept apart from yours, and nothing in their community is sent.

| PIN | Name | From | Learning |
| --- | --- | --- | --- |
| `1234` | Aarav | Pune, India | English |
| `1111` | Bea | Iloilo, Philippines | English |
| `2222` | Oliver | London, England | Spanish |
| `3333` | Camille | Lyon, France | Hindi |
| `4444` | Lucas | São Paulo, Brazil | Japanese |
## Tour

These views are from the demo project; its profiles and activity are fictional. The available controls and content can vary by language and device.

| Listen and understand | Scan a sign or document |
|---|---|
| ![Listen screen for capturing speech](docs/media/tour-listen.jpg) | ![Scan screen for photographs and documents](docs/media/tour-scan.jpg) |
| **Convert a document** | **Read text aloud** |
| ![Document conversion screen](docs/media/tour-convert.jpg) | ![Read Aloud screen](docs/media/tour-read-aloud.jpg) |
| **Practice a language** | **Keep useful phrases** |
| ![Language practice screen](docs/media/tour-learn.jpg) | ![Phrasebook with Hindi and French examples](docs/media/tour-phrasebook.jpg) |
| **Listen to an audiobook** | **Ask the assistant** |
| ![Audiobook episode library and player](docs/media/tour-audiobook.jpg) | ![Language assistant screen](docs/media/tour-assistant.jpg) |
| **Review your progress** | **See how practice adapts** |
| ![Progress and practice analytics](docs/media/tour-progress.jpg) | ![Algorithms screen explaining adaptive practice](docs/media/tour-algorithms.jpg) |

## The story

You can look up how to ask a question. What happens when someone answers? Eaves helps you understand the reply, practice what to say next and remember the phrases that mattered. Keep a photo, a translation and an optional approximate pin in your timeline.

### From an encounter to a lesson

Imagine arriving in a market where you do not understand the reply. **Listen** can capture the speech and show its meaning; **Phrasebook** can keep a useful phrase; **Learn** lets you practice it before trying again. On another day, use **Scan** for a sign or menu, find a greeting through **Maps**, or continue with an **Audiobook** episode. These are example workflows; online recognition, translation and generated lessons depend on the language, provider and connection.

Eaves is intended for travellers, students, new arrivals, multilingual families and people learning with limited connectivity. Built-in phrase practice can work offline. The directory lists languages to explore; inclusion in the directory does not mean that recognition, translation or speech is available or equally reliable for every language.

### How to read the numbers

- The directory contains 7,861 language entries, including 53 featured languages. There are 25 built-in packs of 42 phrases each; these are phrase packs, not full courses.
- The map directory contains 1,240 cities. The audiobook has 29 topics; its seven-minute duration is a target, not a guarantee.
- The reported language-identification measurement was made on held-out text, not recorded speech. Sign-camera recognition estimates supported ASL letter shapes; it is not a sign-language translator and does not recognise ISL.
- Demo profiles and their activity are fictional. Comparisons with other products describe different features and do not establish measured superiority.

## For the judges

| What is scored | Where to see it |
|---|---|
| **Indian languages** | Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi and Odia are heard, translated, spoken and taught. Saaras and Sarvam Translate add 12 more, from Assamese to Urdu |
| **Sarvam products** | Ten, each doing a real job. See [the table](#built-with-sarvam) |
| **Does it work** | Open the site, tap **I am new here**, type 0000, choose a PIN, then try Listen, Scan or Learn. Practice also works with no network |
| **Usefulness** | The words come from where you are: a voice, a sign or a menu becomes a lesson |
| **Originality** | It learns from you on your own device. Reinforcement learning finds which kind of practice teaches you most, and your corrections change what it hears and translates |
| **Polish** | Phone, foldable and desktop layouts, keyboard and screen reader labels, install button, offline practice |

## Try it

[Open Eaves](https://eaves-main.vercel.app) · [Try Translate](https://eaves-main.vercel.app/app/translate)

### Watch the demo

[![Watch Eaves: The Route demo](docs/media/eaves-the-route-thumbnail.png)](https://github.com/k00617500/indus-sarvam-eaves/raw/refs/heads/main/docs/media/eaves-the-route-demo-v2.mp4)

[Watch or download **Eaves: The Route** (MP4, approximately 62 MB)](https://github.com/k00617500/indus-sarvam-eaves/raw/refs/heads/main/docs/media/eaves-the-route-demo-v2.mp4). The film uses a fictional demo profile; feature availability depends on the device and provider.

Tap **Open Eaves**, then **I am new here**. Type **0000**, choose your own four-digit PIN, then type it once more. The keyboard works too. Return in the same browser or installation with your new PIN. There is no email reset. Save a CSV in **Profile → Your data** before clearing browser storage.

For a short walkthrough, choose Hindi, open Translate and try “Could you tell me when the next train leaves?” Listen to the result with **Hear**. Switch to Odia, open **Learn → Market and bargaining**, then try Match. Open **Signs → American Sign Language → Phrases** for animated practice.

Use Node 24 for local development. Run `npm run typecheck` and `npm test` to verify the client and gateway.

<details open>
<summary><b>In a browser</b></summary>

```sh
npm install
npm run web
```

</details>
<details>
<summary><b>On XAMPP (Windows)</b></summary>

```powershell
cd C:\xampp\htdocs
git clone https://github.com/k00617500/indus-sarvam-eaves.git eaves
cd eaves
npm install
$env:EAVES_BASE='/eaves'; npm run build:web
```

By default the preview uses the hosted API. For a local AI gateway, use Node 24 with a private `.env` file containing `SARVAM_KEY` and optional `GEMINI_KEY` for lesson generation. In a separate terminal run `npm run gateway:local`. Set `$env:EAVES_LOCAL_GATEWAY='1'` before building with the XAMPP base above. Only http://localhost can call that loopback server. It counts requests in .expo and runs independently of the hosted quota. Community still uses the hosted feed. Keep the gateway running while testing. Never include secrets in public Expo variables.

Start Apache in the XAMPP Control Panel and open <http://localhost/eaves/>. The folder must be named `eaves`.

</details>
<details>
<summary><b>On an Android phone</b></summary>

Download the [available Android preview APK](https://github.com/k00617500/indus-sarvam-eaves/releases/download/android-092584a66bd8/eaves-android.apk), built from commit `092584a`. It does not include later fixes. A [newer release build](https://github.com/k00617500/indus-sarvam-eaves/actions/runs/52338404672) for commit `cab1697` is in progress; check [Releases](https://github.com/k00617500/indus-sarvam-eaves/releases) for its result. The preview build uses debug signing; it is for testing, not a production distribution identity.

</details>
<details>
<summary><b>On iOS</b></summary>

The [iOS workflow](.github/workflows/ios.yml) builds an unsigned simulator app; the [simulator build for commit `092584a`](https://github.com/k00617500/indus-sarvam-eaves/actions/runs/52310852830) succeeded. Installing a native app on an iPhone requires an Apple signing identity and provisioning; no installable iOS package is currently provided.

</details>
<details>
<summary><b>Install the web app</b></summary>

Press **Install Eaves** on the [landing page](https://eaves-main.vercel.app). Chrome and Edge install it straight away. Other browsers show the exact steps for that device.

</details>

## Features

| | On your device | Online, through the gateway |
|---|---|---|
| **[Convert](https://eaves-main.vercel.app/app/convert)** | Upload or scan one file up to 25 MB. PDFs and images are read online on selection. Preview the source, confirm its main language and optionally translate all pages. Choose PDF, PNG, JPG, HTML or DOCX and download. | Open Document tools for Parse, Extract, Split, Classify or Translate. Sarvam reads scanned pages and Gemini processes text. Editable exports reflow content. |
| **Listen** | Recorder with waveform, pause and playback; noise reduction; a trained language check | Transcript, meaning, likely languages with confidence, language switches |
| **Scan** | PaddleOCR and Tesseract read 16 kinds of writing, from Latin and Chinese to Hindi and Thai (web) | A box, language and translation for each sign or label |
| **Translate** | 42 built-in phrases, language detection as you type | Sarvam for Indian languages, Gemini for the rest. Tap **Fix it** and Eaves uses your version from then on |
| **Voice** | Your answer about gender stays here. Your recording is kept here | Choose one of 37 Sarvam voices, or hear translations in your own (the recording is sent to make that voice) |
| **Assistant** | Clear requests, such as opening a page | Answers in your language, then translates, reads aloud, finds places, starts practice or opens a page |
| **New to this place** | Phrases, signs, tips and emergency numbers for 10 situations | |
| **Audiobook** | Browse 29 scenario-based episodes, with a transcript, chapters and a distinct topic symbol and color for each cover. Destination artwork is provided for selected languages, with a world design as fallback. | Episodes are generated as narrated stories and conversations; supported voices are loaded on demand. |
| **Signs** | Animated ASL practice, illustrated ISL numbers 0–9, a camera mirror and links to sign-language resources. The ISL illustrations have not yet been reviewed by a Deaf ISL signer. Recognition is an estimate and cannot confirm every movement or expression. | |
| **Challenges** | Daily five and 50 levels from Easy to Extreme | Friend challenges, a public leaderboard and a weekly tournament |
| **Progress** | Analytics from your own answers, and an Algorithms page that runs each model live with its measured accuracy | |
| **Profile** | A photo, or one of 50 moving 3D animals from seven continents, each with its own call | |
| **Learn** | Four kinds of practice in 25 languages, opened by a coach that learns what works for you | Lessons for any language in the world list, voices, spoken answers |

- **Demo accounts:** five PINs, each with its own month of records in every module.
- **Share:** a story-size card (1080×1920) with your avatar, streak, a pixel map and a QR code to Eaves.
- **Help on every page:** the “Don’t know how this works?” button points out each part in turn.
- **Messages:** hold a message (or right-click) to react, copy, translate, edit within three minutes, or delete for you or for everyone. Voice messages up to 30 seconds. The add-a-friend box suggests handles, recent first and then the closest match.
- **Settings:** language, profile photo (move and crop), avatar, voice, purposes, place, preferences and data in tabs. A language change applies to every page.
- **Voices and sound:** five voices a page. Speech already heard is kept on the device so it plays at once.
- **Live count:** the header shows how many people are using Eaves now, counted per server instance, so it is approximate.
- 25 built-in packs with 42 phrases each. Match phrases between any two of these packs.
- Any of the 7,861 languages in the world list can be opened. Outside the built-in packs, lessons and translations are made online by AI. How good they are depends on the language: small and extinct ones can be poor, so an unsure lesson is marked as a first draft and every line can be fixed.
- 1,240 cities in 243 countries, each with a language heard there.
- Maps shows dark CARTO streets or a pixel map, with picture pins, address search and saved places, and falls back to a country map stored in the app. Location is asked for once, then a radio wave marks where you are. The private journal stores photos, text and rounded pins. Community supports public threads, opt-in friend requests, messages, blocking and reporting. Scores are self-reported.

## Algorithms, analytics and benchmarks

Eaves links a real-world encounter to practice: speech or text can become a translation, a saved phrase and a later exercise. Its learning estimates and progress analytics run on the device. The **Algorithms** page explains the models interactively; **Progress** shows activity, recall and prediction metrics from the learner's own answers. These personal figures describe the answers recorded on that device, not a clinical assessment or an independently established learning outcome.

| Question | Method in Eaves | What the learner sees |
|---|---|---|
| What language might this be? | An on-device character and word Naive Bayes model, combined with provider results and corrections when available | Candidate languages and confidence; per-language results and common mix-ups on the Algorithms page |
| Is a phrase likely to be known? | Bayesian Knowledge Tracing updates a probability after answers, using assumed parameters | A changing estimate and a recall curve; the page also shows prediction accuracy and Brier score when answers are available |
| What should I practice next? | Thompson sampling favors a mix of weaker, due and goal-related scenes; an on-device Q-learning coach selects exercise types | The sampled scene and its score, plus practice and review suggestions |
| How close was my spoken answer? | Text similarity based on edit distance compares recognized words with the expected phrase | A match score; it is not a complete pronunciation assessment |
| How is my learning going? | Locally recorded attempts, activity and skill estimates | Progress, habits, memory, and accuracy, precision, recall and F1 where sufficient answers exist |

### Eaves' recorded model results

These are **internal evaluations on different tasks**, not comparisons against commercial apps. Results and training code are in [`metrics.json`](src/content/metrics.json), [`train_identify.py`](training/train_identify.py) and [`train_signs.py`](training/train_signs.py).

| Evaluation | Result | Test and limitation |
|---|---:|---|
| Text language identification | **96.9% accuracy** | 2,580 held-out eight-word pieces across 33 languages. This measures text classification, not speech recognition. Malay and Indonesian were among the more difficult distinctions. |
| ASL handshape: small neural network | **96.64% accuracy; 96.71% macro F1** | 1,874 hands in a five-part test. The same person may appear in training and test, so performance on new people may be lower. |
| ASL handshape: nearest neighbours | 96.32% accuracy; 96.45% macro F1 | Same recorded handshape evaluation; retained here as an internal baseline. |
| ASL handshape: logistic regression | 94.61% accuracy; 94.80% macro F1 | Same recorded handshape evaluation; retained here as an internal baseline. |

The handshape results do not measure complete signs, movement, facial expression or ISL recognition. The ISL number illustrations still need review by a Deaf ISL signer. Generated translations and pronunciation guides can be wrong.

### Product feature comparison

This is a **qualitative comparison**, not a head-to-head accuracy, speed or learning-outcome benchmark. Features can vary by language, device and plan; no measured superiority is claimed.

| Area | Google Translate | Duolingo | Eaves |
|---|---|---|---|
| Main emphasis | Translation of text, images and speech | Structured courses and practice | Connects encounters to phrases, practice and progress |
| Real-world input | Camera, text and speech translation | Course-led exercises and speaking activities | Listen, Scan, Translate and document tools |
| Practice | Saved translations and phrasebook | Lessons, speaking activities and review | Situation-based phrases, exercises and locally adapted recommendations |
| Offline | Downloadable languages support some offline translation and camera use | Availability depends on the product and plan | Built-in phrase practice; online generation and some voices need a connection |

Sources for the other products: [Google Translate Help](https://support.google.com/translate/answer/6350850?co=GENIE.Platform%3DAndroid&hl=en), [Google Translate offline languages](https://support.google.com/translate/answer/6142473?co=GENIE.Platform%3DAndroid&hl=en), and [Duolingo's product update](https://investors.duolingo.com/static-files/ac220d7c-e313-4049-b309-1095fd24a86f). A future quantitative comparison would need the same representative inputs, language pairs, devices, scoring criteria and independent evaluation across all products.

## Built with Sarvam

Online features go through one small gateway ([`api/gateway.ts`](api/gateway.ts)).

| Sarvam product | What it does in eaves | Code |
|---|---|---|
| **Saaras** v4 | Turns a clip into text, names the language, and gives the English meaning | [`gateway.ts`](worker/gateway.ts) |
| **Sarvam 105B** | Runs the assistant, picks the words worth learning, and translates pairs the translation models do not cover | [`policy.ts`](worker/policy.ts) |
| **Mayura and Sarvam Translate** | Translation and Latin-letter spelling | [`translate.tsx`](app/app/translate.tsx) |
| **Prism** | A second opinion with a probability for each language when a recording is a close call | [`policy.ts`](worker/policy.ts) |
| **Language check** (`text-lid`) | Tells Hindi or Tamil typed in Latin letters from English | [`translate.tsx`](app/app/translate.tsx) |
| **Bulbul** v3 and v4 | Says phrases aloud, in the voice the person picked | [`voices.ts`](src/core/voices.ts) |
| **Voice cloning** | Reads a translation in the person's own voice, after it hears them say the permission sentence | [`gateway.ts`](worker/gateway.ts) |
| **Dictate** | Turns speech into tidy text for the assistant and for posts | [`assistant.tsx`](app/app/assistant.tsx) |
| **Token Factory** (Gemma 4) | Reads a sign from a photo | [`scan.tsx`](app/app/scan.tsx) |
| **Document AI** | Reads a menu, form or full page in reading order | [`gateway.ts`](worker/gateway.ts) |

**Beyond Sarvam's languages.** Sarvam goes first everywhere. When Saaras is unsure, Google Gemini listens to the same clip. If it hears another language that Saaras knows, Saaras writes the clip down again in that one. Gemini also translates and makes lessons for languages Sarvam does not list, and reads them aloud, or ElevenLabs does when its key is set ([`backup.ts`](worker/backup.ts)). Without a Gemini key, Sarvam 105B does this work.

**Language detection** weighs Saaras, Sarvam 105B and, in close calls, Prism and Sarvam's language check, together with a small Naive Bayes model on the device, trained on 33 languages including Tagalog, Cebuano, Ilocano and Hiligaynon ([training](training/train_identify.py), [`identify.ts`](src/core/identify.ts)). It is right on about 97% of held-out 8-word pieces. That was measured on text, not speech. Malay and Indonesian are often confused.

**Sign letters** are read by a small neural network on 21 hand points, found on the device by MediaPipe. It read 97% of 1,874 volunteer hands correctly in a five-part test. The data does not name its volunteers, so the same person can be in training and test, and a new hand will score lower. The camera scoring covers ASL exercises; the ISL number illustrations are not scored and have not been reviewed by a Deaf signer.

**Train both models yourself:** [open the notebook in Google Colab](https://colab.research.google.com/github/k00617500/indus-sarvam-eaves/blob/main/training/eaves_training.ipynb).

Offline lessons are built in for Hindi, Tamil, Bengali, Telugu, Marathi and Kannada. Gujarati, Malayalam, Punjabi and Odia lessons download by topic. [The gateway](worker/lesson.ts) asks Sarvam 105B first for Indian languages and Gemini first for the rest of the world. It sends only the fixed lesson phrases and the language. Incomplete sets are rejected. Downloaded lessons are stored on the device. Generated translations and pronunciation guides can be wrong.

### Hosting your own copy

Deploy the repository with the included Vercel configuration. Connect a private Vercel Blob store for quotas and Community. Set server variables from `.env.example` in the deployment settings, including `SARVAM_KEY`, `GEMINI_KEY` for missing topics and `CARTO_KEY` for street maps. For a native build or separate frontend, set `EXPO_PUBLIC_API_ORIGIN` to the gateway origin. Keep service credentials out of the client. The existing public site uses a shared quota.

## How it works

```mermaid
flowchart LR
  A[Tap record, with permission] --> B[Noise gate on device]
  B --> C[Sarvam Saaras]
  C --> L[On-device language check picks one]
  L --> D[Bayes: place guess + evidence]
  L --> E[Translation and useful words]
  E --> F[Practice]
  F --> G[Knowledge Tracing per phrase]
  G --> H[Thompson sampling picks the next scene]
  G --> Q[Q-learning picks the kind of practice]
  H --> F
  Q --> F
```

<details>
<summary><b>The data science, one by one</b></summary>

| Question | Method | Code |
|---|---|---|
| Can the noise be turned down? | Spectral gating over an FFT | [`denoise.ts`](src/core/denoise.ts) |
| Which language is around me? | Bayes update of a place prior | [`learn.ts`](src/core/learn.ts) |
| Do I know this phrase? | Bayesian Knowledge Tracing (assumed parameters) | [`learn.ts`](src/core/learn.ts) |
| Which kind of practice teaches me most? | Q-learning, on the device. The reward is a right answer from memory, worth more when unexpected and most a day later | [`coach.ts`](src/core/coach.ts) |
| Is that really the language I heard? | Your corrections and confirmations reweigh the detector | [`fixes.ts`](src/core/fixes.ts) |
| What should I practice next? | Thompson sampling with due, goal and variety nudges | [`learn.ts`](src/core/learn.ts) |
| Did I say it right? | Edit distance | [`learn.ts`](src/core/learn.ts) |
| What is said most here? | Word-frequency mining, on the device | [`learn.ts`](src/core/learn.ts) |
| Where am I? | Foreground GPS and offline outlines | [`map.ts`](src/core/map.ts) |

</details>
<details>
<summary><b>Project layout</b></summary>

```
app/            screens (Expo Router)
src/core/       pure logic, tested
src/motion/     globe, map, pulses, entrances
src/platform/   phone (.ts) and browser (.web.ts) versions
src/providers/  the only cloud calls
docs/           architecture, costs, QA, security, release
```

</details>

## Privacy

Progress stays on your device. The PIN is a local screen lock. CSV files contain personal data in plain text. Community uses a separate device credential and messages are stored on the service without end-to-end encryption. Speech, translation and AI photo reading go through a small gateway on Vercel ([`api/gateway.ts`](api/gateway.ts)) that holds the keys, keeps a call count, and stops at about 500 calls a day and 30 a minute per visitor. Eaves never identifies who is speaking, and copies a voice only for its owner, who ticks a box and says so aloud. Details in [PRIVACY.md](PRIVACY.md).

**Never commit a key.** `.env` is ignored.

## Status

As of 28 December 2026. Automated checks do not establish that every language or feature works with every device and provider. Camera, microphone, upload and playback paths still need complete end-to-end checks across supported devices and languages. The latest live-page test attempt did not render in the test browser, so it does not count as a successful live check. Landing-page music and an ISL review by a Deaf signer remain outstanding.

**Checked**

- [x] 203 automated tests, a typecheck and the web build
- [x] Browser walkthroughs at phone, foldable and desktop sizes, including all five demo accounts
- [x] Independent security/privacy and code reviews on 25 December, findings fixed. Work added after them has not had a second review
- [x] Listen, Scan, Translate and Hear with a real Sarvam key, using made clips and a sample sign
- [x] Listen (Tagalog) and Scan on the live site with real keys, using made audio and a made sign
- [x] On the live site: Hindi and Vietnamese speech named and written down correctly from made clips, Cebuano translation, a Zulu lesson, a Vietnamese voice, and one photo with Thai, Hindi and Filipino signs
- [x] Live Friends search, connection, private edits and MP3 delivery between two temporary profiles, then profile removal
- [x] Document AI and structured document operations with synthetic samples and live provider keys
- [x] Instagram Story PNG downloaded and its QR code decoded
- [x] On Vercel, all five Convert API operations, five file downloads and a PDF read back through Document AI
- [x] Cebuano and Ilocano speech responses from the live gateway
- [x] Public hosting on [Vercel](https://eaves-main.vercel.app)

## Languages

| What you get | Languages |
|---|---|
| Heard, translated, spoken and taught by Sarvam, with lessons | Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia |
| Phrase packs built in, so practice works offline | 25 languages, including Hindi, Tamil, Bengali, Telugu, Marathi and Kannada |
| Listed to choose from | 53 featured languages: the 30 most spoken, more from India and the Philippines, and Europe |
| Anything else | 7,861 entries in the world list. Lessons are made online by AI, and small or extinct languages can be poor |

Packs outside the Indian languages were written by AI and no native speaker has checked any pack. A line that is wrong can be fixed in the app, and Eaves uses your version from then on.

## Credits

**Built with** [Sarvam AI](https://www.sarvam.ai), Claude Code, Indus and The Katalyst.

| Used for | Source | Licence |
|---|---|---|
| Speech, translation, voices, photo reading | [Sarvam AI](https://www.sarvam.ai) | Sarvam's API terms |
| Languages Sarvam does not list | Google Gemini, ElevenLabs | Their API terms |
| World language list | [Glottolog](https://glottolog.org) via `glottolog-cldf` | CC BY 4.0 |
| Cities (the language beside each is a guess) | [GeoNames](https://www.geonames.org) via `all-the-cities` | CC BY 4.0 |
| Street maps | [CARTO](https://carto.com/), [OpenStreetMap](https://www.openstreetmap.org/copyright), [MapLibre](https://maplibre.org/) | CARTO terms, ODbL, BSD-3 |
| Country outlines | [Natural Earth](https://www.naturalearthdata.com/) via `world-atlas` | Public domain |
| Text in photos | [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR), [Tesseract.js](https://github.com/naptha/tesseract.js) | Apache-2.0 |
| Hand tracking | [MediaPipe](https://github.com/google-ai-edge/mediapipe) | Apache-2.0 |
| Hand shapes | [ASLNow!](https://huggingface.co/datasets/sid220/asl-now-fingerspelling) | MIT |
| Fonts | Newsreader, Urbanist | OFL |
