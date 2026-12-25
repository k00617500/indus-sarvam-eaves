<div align="center">

# eaves.

### Hear it. Understand it. Speak it.

A language companion for your first days somewhere you do not know the language, starting with India.<br>
One React Native codebase for web, Android and iOS. No server, no account.

![Expo](https://img.shields.io/badge/Expo-58-000020?logo=expo)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-D9EC5B)
[![Android APK](https://github.com/k00617500/indus-sarvam-eaves/actions/workflows/android.yml/badge.svg)](https://github.com/k00617500/indus-sarvam-eaves/actions/workflows/android.yml)

[Tour](#tour) · [Try it](#try-it) · [Features](#features) · [How it works](#how-it-works) · [Privacy](#privacy) · [Status](#status)

<img src="docs/media/globe.gif" width="300" alt="The eaves landing page with a slowly turning dotted globe">

</div>

Entry for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), **Learn a New Skill** track.

## Tour

![Landing, discover, places and learn screens](docs/media/phones.png)

<details>
<summary><b>Desktop landing page and map</b></summary>

![Landing page](docs/media/landing.png)
![Dotted world map with lines from Manila to Indian cities](docs/media/map.png)

</details>

## The story

You are a Filipino in an Indian public market and you do not understand a word. Open eaves, say where you are, record a short clip with permission, and get the likely language, what was meant, and the phrases worth learning. Say something back. Practise until it sticks.

## Try it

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

Start Apache in the XAMPP Control Panel and open <http://localhost/eaves/>. The folder must be named `eaves`.

</details>
<details>
<summary><b>On an Android phone</b></summary>

Open the [Android APK workflow](https://github.com/k00617500/indus-sarvam-eaves/actions/workflows/android.yml), press **Run workflow**, then download `eaves-apk` from that run. It is signed with a debug key, for testing only.

</details>
<details>
<summary><b>Install the web app</b></summary>

Once hosted: in Chrome or Edge choose **Install app**. On iPhone, Safari, **Share**, then **Add to Home Screen**.

</details>

## Features

| | Without any key | With your own [Sarvam](https://indus.sarvam.ai) key |
|---|---|---|
| **Listen** | | Likely language, meaning, words worth learning |
| **Scan** | Read signs on the device, 10 Indian scripts and English (web) | Translate what was read |
| **Translate** | 42 built-in phrases, full-screen "show them" card | Any English or Filipino sentence, and their reply |
| **Learn** | Say it, understand it, match, in 6 languages | Sarvam voices, spoken answers, 4 more languages |
| **Progress** | Estimates, history, share card | |

Built-in packs: Hindi, Tamil, Bengali, Telugu, Marathi, Kannada. With a key: also Gujarati, Malayalam, Punjabi, Odia.

## How it works

```mermaid
flowchart LR
  A[Tap record, with permission] --> B[Noise gate on device]
  B --> C[Sarvam Saaras: language and text]
  C --> D[Bayes: place guess + evidence]
  C --> E[Translation and useful words]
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
| What should I practise next? | Thompson sampling with due, goal and variety nudges | [`learn.ts`](src/core/learn.ts) |
| Did I say it right? | Edit distance | [`learn.ts`](src/core/learn.ts) |
| What is said most here? | Word-frequency mining, on the device | [`learn.ts`](src/core/learn.ts) |
| Where am I? | Nearest neighbour over city coordinates | [`learn.ts`](src/core/learn.ts) |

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

There is no eaves server, account or analytics. Progress stays on your device. Audio or text leaves it only if you add your own key, and then goes straight to Sarvam, billed to you. Eaves never identifies or copies voices. Details in [PRIVACY.md](PRIVACY.md).

**Never commit a key.** `.env` is ignored.

## Status

- [x] 15 unit tests and a browser walkthrough with stand-in Sarvam replies
- [x] Independent security/privacy and code reviews, findings fixed
- [ ] A test with a real Sarvam key, microphone and camera
- [ ] A test on a real phone
- [ ] Native-speaker check of the phrase packs
- [ ] Public hosting ([how](docs/RELEASE.md))

See the [QA report](docs/QA_REPORT.md), [costs](docs/COSTS.md) and [next steps](NEXT_STEPS.md). Questions or a wrong phrase? [Open an issue](https://github.com/k00617500/indus-sarvam-eaves/issues).

Map outlines: [Natural Earth](https://www.naturalearthdata.com/) via `world-atlas`. Sign reading: [Tesseract.js](https://github.com/naptha/tesseract.js). Font: Urbanist (OFL).

## Languages and credits

- Forty most-used and Indian languages can be picked to learn. Lessons are built in for most; the rest need your Sarvam key or are marked as having no lessons yet. The starter packs outside the Indian languages were written by AI and have not been checked by native speakers.
- The world language list (7,800+ entries) comes from [Glottolog](https://glottolog.org) via `glottolog-cldf`, licensed CC BY 4.0.
- Fonts: Newsreader and Urbanist, both under the SIL Open Font License.
