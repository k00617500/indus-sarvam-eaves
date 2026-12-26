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

## Tour

[Watch the 29-second walkthrough](docs/media/eaves-walkthrough.mp4) of Sarvam translation, an Odia lesson, ASL and the avatar picker. The demo uses sample inputs and has no audio.

| | |
|---|---|
| ![Landing page with a globe made of particles](docs/media/landing.png) | ![Challenge levels](docs/media/challenges.png) |
| ![Choosing one of 49 animals](docs/media/animals.png) | ![Choosing a Sarvam voice](docs/media/voices.png) |
| ![Reading a sample menu](docs/media/scan.png) | ![Your place on the map](docs/media/maps.png) |

## The story

You can look up how to ask a question. What happens when someone answers? Eaves helps you understand the reply, practice what to say next and remember the phrases that mattered. Keep a photo, a translation and an optional approximate pin in your timeline.

## Try it

[Open Eaves](https://eaves-main.vercel.app) · [Try Translate](https://eaves-main.vercel.app/app/translate)

On first use, enter **0000**, choose a different four-digit PIN, then confirm it. Return in the same browser or installation with your new PIN. There is no email reset. Save a CSV in **Profile → Your data** before clearing browser storage.

For a short walkthrough, choose Hindi, open Translate and try “Could you tell me when the next train leaves?” Listen to the result with **Hear**. Switch to Odia, open **Learn → Market and bargaining**, then try Match. Open **Signs → Phrases** for animated practice.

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

Open the [Android APK workflow](https://github.com/k00617500/indus-sarvam-eaves/actions/workflows/android.yml), press **Run workflow**, then download `eaves-apk` from that run. It is signed with a debug key, for testing only.

</details>
<details>
<summary><b>Install the web app</b></summary>

Press **Install Eaves** on the [landing page](https://eaves-main.vercel.app). Chrome and Edge install it straight away. Other browsers show the exact steps for that device.

</details>

## Features

| | On your device | Online, through the gateway |
|---|---|---|
| **Listen** | Recorder with waveform, pause and playback; noise reduction; a trained language check | Transcript, meaning, likely languages with confidence, language switches |
| **Scan** | PaddleOCR and Tesseract read 16 kinds of writing, from Latin and Chinese to Hindi and Thai (web) | A box, language and translation for each sign or label |
| **Translate** | 42 built-in phrases, language detection as you type | More than 100 languages, typed or spoken |
| **Voice** | Your answer about gender and your recording stay here | Choose one of 37 Sarvam voices, or hear translations in your own |
| **Assistant** | Clear requests, such as opening a page | Answers in your language, then translates, reads aloud, finds places, starts practice or opens a page |
| **New to this place** | Phrases, signs, tips and emergency numbers for 10 situations | |
| **Signs** | Animated ASL practice for 26 letters and 40 signs, with a web camera guide. Recognition is an estimate and cannot confirm every movement or expression. | |
| **Challenges** | Daily five and 40 levels in four tiers | Friend challenges, a public leaderboard and an optional weekly cup |
| **Progress** | Analytics from your own answers, and an Algorithms page that runs each model live with its measured accuracy | |
| **Profile** | A photo, or one of 49 moving 3D animals from 7 regions, each with its own call | |
| **Learn** | Say it, understand it, match, in 25 languages | AI voices, spoken answers |

- 25 built-in packs with 42 phrases each. Match phrases between any two of these packs.
- 53 learning language choices with the available lesson type shown beside each. The offline world directory covers 7,861 entries across regions.
- Maps shows CARTO streets in dark or light mode, or a pixel map, with picture pins, address search and saved places, and falls back to a country map stored in the app. Location is asked for once, then a radio wave marks where you are. The private journal stores photos, text and rounded pins. Community supports public threads, opt-in friend requests, messages, blocking and reporting. Scores are self-reported.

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

**Not connected:** Voice Agents need an agent made in Sarvam's dashboard first, and we found no public API for Cowork. Dubbing for video does not fit a phrase app.

**Other languages.** Saaras writes speech down as if it were Indian or English. When it is unsure, Sarvam 105B works out the language really spoken, restores its spelling and gives the meaning. 105B also translates pairs the translation models do not cover. For languages Bulbul does not speak, the voice on the device reads instead.

**Language detection** weighs Saaras, Sarvam 105B and, in close calls, Prism and Sarvam's language check, together with a small Naive Bayes model on the device, trained on 33 languages including Tagalog, Cebuano, Ilocano and Hiligaynon ([training](training/train_identify.py), [`identify.ts`](src/core/identify.ts)). It is right on about 97% of held-out 8-word pieces. That was measured on text, not speech. Malay and Indonesian are often confused.

**Sign letters** are read by a small neural network on 21 hand points, found on the device by MediaPipe. It read 97% of 1,874 volunteer hands correctly in a five-part test. The data does not name its volunteers, so the same person can be in training and test, and a new hand will score lower. No Deaf signer has reviewed the page. Indian Sign Language is not included yet.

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
  H --> F
```

<details>
<summary><b>The data science, one by one</b></summary>

| Question | Method | Code |
|---|---|---|
| Can the noise be turned down? | Spectral gating over an FFT | [`denoise.ts`](src/core/denoise.ts) |
| Which language is around me? | Bayes update of a place prior | [`learn.ts`](src/core/learn.ts) |
| Do I know this phrase? | Bayesian Knowledge Tracing (assumed parameters) | [`learn.ts`](src/core/learn.ts) |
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

Progress stays on your device. The PIN is a local screen lock. CSV files contain personal data in plain text. Community uses a separate device credential and messages are stored on the service without end-to-end encryption. Speech, translation and AI photo reading go through a small gateway on Vercel ([`api/gateway.ts`](api/gateway.ts)) that holds the keys, keeps call counts and short-lived scrambled network addresses for the rate limit, and stops at 100 calls a day and 10 a minute per visitor. Eaves never identifies who is speaking, and copies a voice only for its owner, who ticks a box and says so aloud. Details in [PRIVACY.md](PRIVACY.md).

**Never commit a key.** `.env` is ignored.

## Status

- [x] Automated tests and browser walkthroughs at phone, foldable and desktop sizes
- [x] Independent security/privacy and code reviews, findings fixed
- [x] Listen, Scan, Translate and Hear with a real Sarvam key, using synthetic clips and a sample sign
- [x] Listen (Tagalog) and Scan on the live site with real keys, using made audio and a made sign
- [ ] Cebuano and Ilocano speech with real keys
- [ ] Own-voice speech with real keys
- [ ] Document AI with a real key
- [ ] A test with a real microphone and camera
- [ ] A test on a real phone
- [ ] Native-speaker check of the phrase packs
- [x] Public hosting on [Vercel](https://eaves-main.vercel.app)

See the [QA report](docs/QA_REPORT.md), [costs](docs/COSTS.md) and [next steps](NEXT_STEPS.md). Questions or a wrong phrase? [Open an issue](https://github.com/k00617500/indus-sarvam-eaves/issues).

Streets: [CARTO](https://carto.com/) with data from [OpenStreetMap](https://www.openstreetmap.org/copyright), drawn by [MapLibre](https://maplibre.org/). Map outlines: [Natural Earth](https://www.naturalearthdata.com/) via `world-atlas`. Text in photos: [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) (Apache-2.0) and [Tesseract.js](https://github.com/naptha/tesseract.js). Hand tracking: [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache-2.0). Hand shapes: [ASLNow!](https://huggingface.co/datasets/sid220/asl-now-fingerspelling) (MIT). Font: Urbanist (OFL).

## Languages and credits

- The featured list includes 30 widely spoken languages, ten additional languages from India and Punjabi. Lessons are built in for most; the rest use Sarvam or are marked as having no lessons yet. The starter packs outside the Indian languages were written by AI and have not been checked by native speakers.
- The world language list (7,800+ entries) comes from [Glottolog](https://glottolog.org) via `glottolog-cldf`, licensed CC BY 4.0.
- Fonts: Newsreader and Urbanist, both under the SIL Open Font License.
