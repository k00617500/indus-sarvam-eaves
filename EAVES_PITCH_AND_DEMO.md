# EAVES — Hear it. Understand it. Speak it.

**Pitch, product walkthrough and technical reference** · Prepared 28 December 2026

[Live site](https://eaves-main.vercel.app/) · [GitHub repository](https://github.com/k00617500/indus-sarvam-eaves) · [Local README](README.md) · [Privacy](PRIVACY.md)

> **Evidence note:** This document describes the local checkout, which has uncommitted changes and may differ from GitHub and the deployed site. The GitHub and live-site pages could not be independently opened during this review; deployment checks below are project-reported, not newly witnessed. Product counts are checkout-specific, not verified usage or impact statistics.

## 1. Hook

**You can look up how to ask a question. But what happens when someone answers?**

EAVES helps you hear the reply, understand the words around you, respond with confidence and turn the phrases you encounter into practice you can return to.

**One-line pitch:** EAVES is a multilingual companion that connects real-world listening, translation, reading and conversation with personalised language practice.

## 2. Problem

Language barriers appear in ordinary moments: asking for directions, reading a menu, understanding an answer, filling in a form or joining a new community. A one-off translation can solve the immediate question while leaving the person dependent on the next lookup. A learner also needs useful context, opportunities to practise, feedback and a reason to return.

The challenge is especially relevant for people moving across languages and for speakers whose languages have less reliable digital support. Speech can be noisy, code-mixed or unfamiliar; written text can use different scripts; and generative systems can produce plausible but incorrect answers. Access, privacy and the uneven quality of coverage matter as much as the interface.

## 3. Statistics and evidence

- UNESCO reports that **40% of the world's population does not access education in a language they understand**. This is an education statistic, not a measured EAVES market size or impact. [UNESCO factsheet](https://articles.unesco.org/sites/default/files/medias/fichiers/2025/09/ild-2025-factsheet.pdf).
- EAVES lists **7,861 language entries**, **53 featured languages**, **25 built-in phrase packs** with 42 phrases each, and **1,240 cities in 243 countries or territories**, according to the project. An entry in a directory is not a guarantee of reliable translation, lessons or speech.
- Its text language-identification model reports **96.9% accuracy on 2,580 held-out eight-word text pieces across 33 languages**. This is not speech-recognition accuracy; results vary by language. Malay recall in this test is 33.3%. [Metrics](training/identify-metrics.json).
- Its shipped sign-letter model reports **96.64% accuracy and 96.71% macro F1** on 1,874 hand examples in a five-part test. The same volunteer may appear in training and test, so this is not a dependable measure for new signers. It is not a full sign-language translator. [Metrics](training/signs-metrics.json).
- The README records **181 automated tests**, typechecking, web build and live-provider checks as of 26 December 2026. These are historical project reports, not tests rerun for this document.

## 4. Solution: EAVES

EAVES brings a practical loop into one app:

**Encounter → listen or scan → understand → hear or respond → save → practise → revisit progress.**

A user can start without an online account or their own API key, use built-in practice offline, and access online AI through a gateway subject to availability and shared limits. A local PIN protects access on the device; it is not an online account recovery mechanism. Some features require permissions, a network, supported browsers, and available third-party services.

## 5. Demo: module by module

**Setup:** Open [EAVES](https://eaves-main.vercel.app/), choose **I am new here**, enter `0000`, then choose and confirm a four-digit PIN. Alternatively, the project documents demo profiles at [Start](https://eaves-main.vercel.app/start): Aarav `1234`, Bea `1111`, Oliver `2222`, Camille `3333`, Lucas `4444`. These are invented profiles with simulated activity; do not present them as real users or growth data. The following is a presenter script based on the checkout, not a newly observed live walkthrough.

| Module | Demonstration and functionality | User benefit / qualification |
|---|---|---|
| Home and onboarding | Select a language, purpose and profile; show the home screen and its activity/streak. | A focused starting point; local profile and PIN stay tied to the browser or installation. |
| Listen | Record a short permitted clip; show waveform, pause/playback, language suggestions, transcript and meaning. | Helps interpret an answer; noise reduction and language checks assist, but recognition and confidence can be wrong. Audio is sent to online services when requested. |
| Translate | Translate “Could you tell me when the next train leaves?” into Hindi; play **Hear**; use **Fix it** to save a correction. | Move from text to a spoken response and retain a preferred correction. Translation and online voice require service access. |
| Scan | Photograph or upload a sign or menu; view detected text and translations by region. | Gives context to written language. OCR and translation may miss or misread text; web OCR uses PaddleOCR/Tesseract. |
| Convert / Document tools | Select a file up to 25 MB, review language, optionally translate, then export PDF, PNG, JPG, HTML or DOCX; demonstrate Parse, Extract, Split, Classify or Translate. | Helps work with documents and scanned pages; editable exports reflow content. Online parsing and AI operations require services. |
| Voice | Preview a choice among 37 app-listed Sarvam voices and play a phrase; optionally demonstrate own-voice creation only with the owner's explicit checked and spoken consent. | Makes replies audible and personalised. Voice cloning sends the owner's recording for processing and is not speaker identification. |
| Assistant | Ask to open a page, find a place, translate or begin practice. | Reduces navigation friction; online responses and actions depend on the service and request. |
| Learn / Practice | Open a topic such as Market and bargaining and try a matching exercise; show the coach choosing practice. | Converts everyday phrases into repeated practice. Built-in packs work offline; other content may need generation and review. |
| Audio lessons / Playbooks | Open a two-host topic and show transcript, language pair and level; play a supported voice when available. | Provides listening practice in context. The project lists 29 topics and a seven-minute target, not a guaranteed duration. |
| Signs | Pick a country, watch a letter or number being formed, answer **Name the hand**, then open ASL phrases and the web camera guide. | Supports introductory sign practice. Recognition is an estimate, cannot validate all motion or facial expression, and does not recognise ISL; no Deaf signer has reviewed the page according to the project. |
| Challenges | Show Daily Five, level progression, and optional friend challenges, leaderboard and weekly tournament. | Gives users short goals and social motivation; scores are self-reported. |
| Progress and Algorithms | Open progress analytics and the Algorithms page; explain how local answers inform recommendations and show the stated model results. | Makes progress and decisions visible; model estimates are not certified proficiency. |
| Explore / Maps | Search a city, change map style and save a place; show country-map fallback and optional approximate location. | Relates languages to places and travel; permission is needed for location. |
| New to this place / Guide | Show a situation, useful phrases, signs, tips and emergency numbers. | Provides a starting point for unfamiliar situations. Verify critical and emergency information locally. |
| Phrasebook | Save useful phrases and revisit them. | Turns a one-time lookup into a reusable personal reference. |
| Journal | Add a note or photo and optional rounded location pin to a timeline. | Keeps personal context around encounters. |
| Community / Friends / Rooms | Show public threads, opt-in friend requests, messaging, blocking and reporting; show message reactions, translation, editing and deletion options. | Offers social practice. Community is shared online; messages are stored on the service without end-to-end encryption. Do not send a real message in a demo without permission. |
| Profile / Settings / Share | Choose a photo or one of 50 animal avatars; review language, voice, data and privacy settings; create a story card with streak, map and QR code. | Gives users control and a shareable snapshot; share only deliberately. CSV exports contain personal data in plain text. |
| Read aloud | Open the read-aloud screen and demonstrate available speech playback. | Provides an audio route to text; availability depends on language and device/provider support. |

**Suggested five-minute story:** set Hindi → translate and hear the train question → use Listen for the reply → scan a sign → practise a related market phrase → show progress and the sign-language resource → close with privacy and language limitations. Use test material, a quiet room and a prepared offline fallback; live AI depends on the network and quota.

## 5A. Onboarding: configure EAVES around the person

**Pitch:** A language companion should begin by understanding the learner's context. Onboarding turns a generic app into a more relevant starting point: the user's languages, goals, place and preferences influence what they see and practise. The setup shows progress, supports Back and, after the initial background step, offers Skip. An **Explore without setup** option appears on the profile step; settings can be changed later.

| Screen / step | What the person does | How it helps |
|---|---|---|
| Welcome | Read the introduction to hearing, understanding and speaking. | Establishes the promise and prepares a new user for the setup. |
| Your background | Choose one to three background languages and enter the required background details, including nationality. The first language guides the host and subtitles. | Makes the experience easier to understand from the start. Language and nationality are user-provided context, not proof of identity or ability. |
| Make your profile | Choose a companion or add a photo and profile details; optionally explore without completing setup. | Makes the experience recognisable and personal while allowing a faster route into the app. |
| How do you identify? | Optionally answer the gender question. | The app says it uses the answer only to sort selectable voices; it is not required to learn. |
| Choose your voice | Preview and select a reading voice. | Gives spoken phrases a voice the learner prefers. |
| Your languages | Choose the app language and a language to learn. | Separates the language used to navigate from the learning goal. |
| What brings you to Eaves? | Select one or more purposes. | Reorders which practical scenes appear first, so a traveller and another learner need not start in exactly the same place. |
| Where are you exploring? | Choose a place. | Suggests a language relevant to the place; the screen explicitly recognises that people in any place speak many languages. |
| How do you like to learn? | Choose learning preferences. | Helps tailor the initial experience; choices can be changed later. |
| My Voice | Optionally record the consent sentence for supported languages and set up the user's own voice. | Offers personalised playback. Voice cloning requires the owner's explicit checked and spoken consent and sends the sample for processing. |
| First conversation | Review the selected language and a suggested scene, listen, speak and try the phrase from memory; start exploring. | Turns setup into an actionable first learning moment informed by the selected purpose and place. |

**Show it in a pitch:** Walk through a learner who speaks English, wants Hindi for travel and chooses a market-related purpose. Show how language, voice and place choices lead into a relevant first phrase. These are example choices, not a claim that every user receives the same scene. See [onboarding.tsx](app/onboarding.tsx).

## 5B. Scan: turn a place or everyday document into understanding

**Pitch:** Point at the world and make its written language useful. EAVES can read a sign, direction board, menu or label as separate regions, show the words and translation, and use available clues to suggest a place and relevant languages. It connects the immediate need—“what does this say?”—with the next step—“what language could I learn here?”

1. **Capture:** take a photo or choose one already on the device. Camera permission is requested when needed; Scan rejects files over 15 MB. Crop or select an area when text is small, and rotate the image if necessary.
2. **Read:** scene mode sends an image for online visual reading, returning boxes for detected signs or labels, original text, language and translation. On supported web setups, on-device OCR can read selected scripts using PaddleOCR or Tesseract; scene mode can fall back to local reading when the service is unavailable. Local OCR does not imply offline translation for arbitrary text.
3. **Review:** select a text region, inspect and edit the recognised words or language and view the translation. Image quality, script, model coverage and translation service affect the result.
4. **Explore a possible place:** when the image provides a recognisable place clue, the app can use it; otherwise it may use available device location and the dominant recognised language, with compatibility checks. A language can also point to a likely country when location does not fit. **This is an estimate, not verification of the photographed place or the user's actual location:** common languages cross borders and place names may be ambiguous. The code sometimes uses a country-map centre, not an exact photograph location. Show the clue and let the person review it.
5. **Act:** use the suggested context and available language options to explore or practise; verify any directions and important information independently.

**Everyday demonstrations:** a station sign or directional board to understand where to go; a restaurant menu to inspect dish names; a shop label or notice to understand a purchase or opening information; a photographed form or printed page to read its text. For longer documents, use **Convert / Document tools**: select a document or scan, review its detected language and use the available parse, extract, classify, split, translate and export operations. Scan's 15 MB image limit and Convert's 25 MB file limit are separate. AI results are not a substitute for reliable medical, legal, financial or emergency interpretation.

**Live demo line:** “This sign does more than give me a translation. It can give EAVES clues about a place and its languages, and then help me practise what I might need next.” Sources: [Scan](app/app/scan.tsx), [place inference](src/core/whereabouts.ts), [Convert](app/app/convert.tsx).

## 5C. Maps: tap a place, meet its language

**Pitch:** A map becomes a doorway into conversation. EAVES connects places with language information, greetings, saved memories and a path into practice.

1. Open **Maps** and browse the 1,240 city entries, search for a city, country or saved pin, or use connected address search. Map styles include light/dark street maps and a pixel view, with a bundled country-map fallback.
2. **Tap a city or place** to open its card. Where present, it shows the city, a language and greeting, plus country-level language information. Play the greeting and tap **Learn** to set an eligible language as a learning target and open practice.
3. Tap a point to drop a pin. Where supported, the app looks up an address; name and save the place with an icon, copy an available address, or create a post from there. Browse **My places**, **Pinned posts** and **Say hello in** lists.
4. Tap **Directions** to open OpenStreetMap directions externally. These are directions to the selected point, not an EAVES guarantee of a safe or accurate route.
5. With permission, show the user's approximate position. Location and saved context have privacy implications; address search and street tiles depend on available services. A photo or post is shared publicly only when the user chooses to publish it.

**Demo:** Tap a city → hear its greeting → choose **Learn** → return to Maps → drop and save a personal pin → open the directions link. This shows the connection between discovery, real-world use and continuing practice. [Maps implementation](app/app/maps.tsx).

## 5D. Listen: hear the conversation through the noise

**Pitch:** Imagine standing in a busy public market. A vendor answers your question, but there is traffic, a fan, footsteps and chatter all around you—and the answer is in a language you do not understand. **EAVES Listen helps you capture the spoken answer, reduce some background noise, identify the likely language, read the words and understand their meaning.** It then turns that moment into words and phrases you can practise.

### The market demonstration

1. Open **Listen** and, if prompted, allow microphone access. Choose **Detect language** or select the language if you already know it.
2. With the speaker's permission, tap **Record** and hold the device close enough to hear a short answer. The screen shows an active recording indicator, timer and waveform; you can pause, resume or discard.
3. Tap **Stop**. EAVES prepares the recording and sends it through the gateway for transcription. Show the progress stages: background noise reduction, speech-focused processing, then identification of the language and words.
4. Show the result: **likely language**, agreement among available checks where displayed, the **spoken words**, and their **English meaning**. If language switches are detected, the app can show separate text segments. Play the recording or the English audio, and copy the words or open **Translate** for another translation.
5. If the language is wrong, choose the correct one and EAVES processes the clip again with that language specified. Confirm a correct suggestion; local corrections can inform later checks.
6. Show **Worth learning from that** or **Heard most around you**, save a useful term when offered, and use **Say something back** to practise a suitable phrase. Recent clips and words can be revisited locally.

**Presenter line:** “I don't just hear an unfamiliar answer. EAVES helps me see what was said, understand the meaning and practise a response I can use next time.”

### What happens technically

| Stage | What EAVES does | Why it matters |
|---|---|---|
| **Capture** | Records a user-started clip using the microphone, with visual feedback and pause/stop controls. The gateway accepts up to two minutes and splits longer supported WAV clips into 30-second parts for Saaras. | The user controls the recording and can capture a specific interaction. |
| **Clean** | Where the recording pipeline supports it, on-device processing removes low-frequency rumble, uses FFT spectral gating to attenuate relatively steady background noise, raises quiet speech and lowers gaps estimated to contain no voice. | Can make speech clearer against noise such as fans or traffic hum. It **cannot reliably remove other people talking or loud music**, isolate a chosen speaker, or guarantee intelligible speech in a crowded market. Processing may also distort audio. |
| **Recognise speech** | Sarvam **Saaras v4** transcribes speech. Depending on the language, confidence and configuration, Gemini or Sarvam 105B can provide an additional interpretation; Saaras may be retried with a suggested supported language. | Converts the captured sound into text. “Voice recognition” here means **speech-to-text**, not identifying who a person is. |
| **Identify language** | Combines available speech/model signals and local text-language checks; close calls can invoke Sarvam Prism and text language identification. User corrections can change later weighting. | Offers a likely language and alternatives, including for unfamiliar or mixed-language speech when signals permit. Agreement percentages are model signals, not guaranteed probabilities of correctness. |
| **Translate and continue** | Displays an English meaning when available, and can hand recognised text to Translate. For eligible Indian-language results, useful terms may be suggested; the app can display local word counts and response phrases. | Connects immediate comprehension to a phrasebook and further practice. Translation and generated terms require review. |

**Practical conditions:** The example is a use case to demonstrate, not a verified benchmark in a real market. Use a consenting speaker, keep the microphone near the intended voice and retry somewhere quieter if the result is unclear. Overlapping speech, distance, accent, code-switching and sudden noise can reduce accuracy. Listen is not continuous ambient surveillance: recording starts on the user's action and stopping sends the clip for online processing. Audio and transcripts may contain other people’s voices or sensitive information; obtain appropriate permission and review the [privacy policy](PRIVACY.md). Online transcription requires a connection, available provider services and quota.

**Evidence:** [Listen screen](app/app/listen.tsx) · [Recorder](src/features/Recorder.tsx) · [speech cleaning](src/core/clip.ts) · [spectral gating](src/core/denoise.ts) · [gateway](worker/gateway.ts). The existing 96.9% language-identification figure in section 3 is from held-out **text**, not a measurement of Listen's accuracy in noise.

## 6. Languages: what support actually means

Language selection, offline phrases, AI-generated lessons, speech and high-quality translation are different capabilities. Do not say that all 7,861 directory entries are fully supported. The complete language directory is in [world.json](src/content/world.json); its entries can be searched in the app. Generated content for low-resource or extinct languages can be poor; uncertain lessons can be marked as drafts and corrected.

| Coverage | Languages / scope |
|---|---|
| Ten Indian languages in EAVES's Sarvam hear/translate/voice set | Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi and Odia. English is also supported for relevant Sarvam operations. |
| Additional Sarvam speech/translation languages listed in code | Assamese, Urdu, Nepali, Konkani, Kashmiri, Sindhi, Sanskrit, Santali, Manipuri, Bodo, Maithili and Dogri. Voice, lessons and operation-specific support must be checked separately. |
| Featured list | Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Cebuano, Hiligaynon, Ilocano, Italian, Dutch, Swedish, Polish, Ukrainian, Greek, Malay, Hebrew, Finnish, English, Mandarin Chinese, Spanish, Modern Standard Arabic, French, Portuguese, Indonesian, Urdu, Russian, German, Japanese, Nigerian Pidgin, Egyptian Arabic, Vietnamese, Swahili, Hausa, Turkish, Western Punjabi, Tagalog, Cantonese, Wu Chinese, Persian, Korean, Amharic, Thai, Assamese, Maithili, Bhojpuri, Rajasthani, Kashmiri and Konkani. See [places.ts](src/core/places.ts). |
| 25 built-in packs | English, Tagalog, Hindi, Tamil, Bengali, Telugu, Marathi, Kannada, Arabic, German, Spanish, Persian, French, Indonesian, Japanese, Korean, Portuguese, Russian, Swahili, Thai, Turkish, Urdu, Vietnamese, Cantonese and Mandarin Chinese. These are phrase packs, not complete courses; see [packs.ts](src/content/world/packs.ts). |
| Other languages | The directory also includes many more names, including low-resource and historical languages. Online generation and provider fallback are best-effort and vary by language. |
| Signed languages | Introductory Indian Sign Language resources and animated American Sign Language practice. ASL camera recognition is limited to supported letter shapes, not complete language interpretation. |

AI-written packs outside the Indian languages have not been checked by native speakers according to the README. The code's source-of-truth coverage tables are [places.ts](src/core/places.ts), [languages.ts](src/core/languages.ts), [support.ts](src/core/support.ts) and [registry.ts](src/core/registry.ts). Sarvam product coverage and EAVES integration coverage are not identical.

## 7. Sarvam products: what each does

All requests involving private provider credentials go through the project's gateway; precise model availability can change. [Sarvam model documentation](https://docs.sarvam.ai/api/getting-started/welcome).

| Product | Role in EAVES | Example |
|---|---|---|
| Saaras v4 | Speech-to-text, language identification and speech translation where supported. | Record a Hindi answer and read its transcript and meaning. |
| Sarvam 105B | Assistant, useful-word selection, lesson generation and fallback translation/reasoning. | Ask for practice or generate a topic. |
| Mayura / Sarvam Translate | Translate text and produce transliteration where supported. | Translate and display a phrase in an Indian language. |
| Prism | Additional language assessment in close cases. | Help distinguish competing language hypotheses. |
| Text language identification | Detect language of text, including supported romanised input. | Help distinguish Roman-script Hindi from English. |
| Bulbul v3/v4 | Text-to-speech in supported voices and languages. | Hear the translated phrase. |
| Voice cloning | Produce speech in the user's own voice after explicit checked and spoken consent. | Hear a response in the consenting owner's voice. |
| Dictate | Speech input converted to text for assistant and posts. | Speak an assistant request. |
| Token Factory / Gemma 4 | Image-based sign reading. | Read text in a photo of a sign. |
| Document AI | Extract and structure text from pages, scans and forms. | Read a scanned menu or document. |

These are integration roles reported by the project, not claims that every operation works for every language. Sarvam Voice Agents, Cowork and video dubbing are not integrated according to the README. Google Gemini supplies certain fallback speech, translation, lesson and document functions; ElevenLabs can supply a voice when configured. The code describes service routing; the provider and result can vary by configuration and language.

## 8. Technical architecture and services

```mermaid
flowchart LR
  U[User: voice, image, text or practice] --> A[Expo / React Native app]
  A --> L[On-device storage, phrase packs and learning logic]
  A --> G[Server gateway: validation and quotas]
  G --> S[Sarvam speech, language, AI and document services]
  G --> F[Gemini / optional ElevenLabs fallback]
  A --> M[Map and location services]
  A --> C[Opt-in community service]
  L --> P[Personalised practice and progress]
```

- **Client:** TypeScript, React 19, React Native 0.88, Expo 58, Expo Router, React Native Web; installable PWA and native project. Responsive layouts, accessibility labels, keyboard support and page guides are project-reported features.
- **Device functions:** Expo audio, location, image/document pickers, file system, speech, SQLite and secure storage; web IndexedDB. Browser/device support differs.
- **AI and vision:** Sarvam APIs; Google Gemini and optional ElevenLabs; PaddleOCR, Tesseract.js, MediaPipe hand landmarks, ONNX Runtime Web and a small trained classifier. FFT-based noise gating runs on device where supported.
- **Documents and graphics:** PDF.js, pdf-lib, fflate, Three.js, SVG, QR generation and image tools. MapLibre and CARTO maps, with bundled Natural Earth outlines as a fallback.
- **Infrastructure:** Vercel static hosting and gateway, Vercel Blob for configured quotas/community, with Cloudflare build/worker files and a local Node gateway also present. Hosting and provider usage are subject to their terms and limits; a free user experience does not mean provider calls are free to operate. [Costs](docs/COSTS.md).
- **Quality tooling:** TypeScript typechecking and Vitest; tests cover learning, privacy-related policy, translation, signs, documents and other modules. See [package.json](package.json) and [tests](tests/).
- **Privacy:** Progress and local learning stay on device; online processing sends relevant text, audio or images to providers. Community content is stored on the service, and messages are not end-to-end encrypted. Location and camera/microphone use require permission. Read [PRIVACY.md](PRIVACY.md) before presenting data-handling details.

## 9. Analytics and algorithms

These are mechanisms implemented in the checkout, not proof that EAVES improves learning outcomes. Personalisation uses local activity rather than an independently validated educational outcome model.

| Method | What it does | Why it helps / caveat |
|---|---|---|
| FFT spectral gating | Reduces background noise before speech processing. | Can improve audibility but may distort speech and does not guarantee recognition. |
| Language evidence and Bayes update | Combines place prior and language evidence; local corrections can adjust weighting. | Provides a context-aware guess, not certainty. |
| Character/text Naive Bayes | Estimates language from text across a trained set. | Adds a local signal; 96.9% is the specific held-out text result described above, not real-world audio accuracy. |
| Bayesian Knowledge Tracing | Estimates knowledge per phrase and mode from responses. | Helps identify material to revisit; parameters are assumed, not individually validated. Reveals do not count as recall. |
| Thompson sampling | Balances practice of promising scenes with exploration, due items, goals and variety. | Helps choose the next scene while avoiding a fixed sequence. |
| Q-learning | Learns which practice mode produces better recall rewards on the device. | Adapts activity selection; reward is a proxy, not proof of long-term fluency. |
| Edit distance | Compares a response with an expected phrase. | Offers simple textual feedback, not a complete pronunciation or semantic assessment. |
| Word frequency | Finds frequently encountered words locally. | Surfaces potentially useful vocabulary; common does not always mean important. |
| MediaPipe landmarks + neural network | Estimates ASL letter shapes from 21 hand points. | Enables an introductory camera guide, subject to the evaluation and signer limitations above. |
| Local progress analytics | Summarises a user's answers and activity. | Makes personal progress visible; not population-level product analytics or externally verified learning gains. |

## 10. Benchmarking: EAVES, Google Translate and Duolingo

This is a **qualitative feature comparison**, not a controlled performance benchmark. Feature availability, pricing, language pairs, device and region vary. No shared test set, independent head-to-head accuracy, latency, retention or learning-outcome results were found in the checkout.

| Dimension | EAVES | Google Translate | Duolingo |
|---|---|---|---|
| Main emphasis | Real-world language encounters connected to personalised practice and community. | Translation across text, camera and speech, with learning tools. | Structured, gamified courses and practice, with social and AI features in selected offerings. |
| Real-world input | Listen, Scan, Translate and document tools; capability varies by provider. | Text, camera, conversation and live speech features; device/region restrictions apply. | Primarily course-led learning and practice; functionality varies by course and plan. |
| Practice and retention | Phrase packs, scene practice, local adaptive models, streaks and challenges. | Offers language practice, speaking feedback and streaks in supported markets. | Extensive structured lessons, progress and gamification; selected AI roleplay/video features. |
| Offline | Built-in phrase practice works offline; online AI functions require connectivity. | Downloadable languages support offline translation in supported cases. | Offline availability varies by product, platform and subscription. |
| Coverage | 25 built-in packs; 7,861 names in directory; operational quality varies and some content is AI-generated. | Broad translation and downloadable language support; feature coverage varies. | Numerous courses with different depth and availability by learner language. |
| Distinctive opportunity | Connect a personally relevant encounter, saved context and adaptive practice; strong Indian-language integration and local-first progress. | Mature translation tools, offline downloads and advanced live translation. | Dedicated learning product, broad course catalog and established practice experience. |
| Evidence boundary | Internal model evaluations; no demonstrated advantage over either competitor. | Product descriptions are not a head-to-head result against EAVES. | Course availability and published product claims are not a head-to-head result against EAVES. |

Sources: [Google Translate help](https://support.google.com/translate/answer/10421057?hl=en), [offline downloads](https://support.google.com/translate/answer/6142473?hl=en-GB-0), [Google learning and live translation](https://blog.google/products-and-platforms/products/translate/language-learning-live-translate/), [Duolingo courses](https://en.duolingo.com/courses), [Duolingo course expansion](https://investors.duolingo.com/node/10901/pdf).

**To establish a real benchmark:** preregister the same consented multilingual audio, text, image and document samples; compare exact language pairs, network/device conditions, word error rate, translation quality with qualified native reviewers, latency and cost. Separately run an ethically recruited learning study with baseline, delayed recall and retention measures. Report sample sizes, uncertainty, failures and versions; do not extrapolate the internal sign or text scores to competitors.

## 11. Who uses EAVES and why they return

| Audience | Immediate value | Reason to return |
|---|---|---|
| Travellers and new arrivals | Understand signs, directions, food and transport. | Keep useful phrases, places and journal entries, then practise before the next encounter. |
| Students and everyday learners | Hear, read and rehearse practical language in context. | Short exercises, streaks, audio lessons and a coach adapt to activity. |
| People moving across Indian languages | Access Sarvam-backed speech and text in supported Indian languages. | Build a personal phrasebook and practise common local situations. |
| Multilingual families and communities | Explore languages, voice, phrases and optional social practice. | Keep familiar words and maintain voluntary connections. |
| Users exploring sign languages | Access beginner ASL practice and ISL resources. | Revisit lessons and animations; use qualified sign-language instruction for reliable learning. |
| People with limited connectivity | Use installed built-in phrase packs and practice. | Continue a learning habit offline and sync expectations to what actually works locally. |

These are intended audiences and product hypotheses. No user research, retention rate or causal impact is established by the materials reviewed. Users have a reason to stay when EAVES repeatedly helps with a real task, makes their saved phrases useful and respects their control over data—not because a streak alone proves learning.

## 12. Market opportunity and growth — pitch sections 06–09

### 06. Market opportunity

**Pitch:** People do not encounter language barriers only during scheduled lessons. Travel, migration, work and everyday learning create repeated moments when understanding and practice can meet in one experience.

**Demand signals, not EAVES users:** UN Tourism estimates **1.5 billion international tourist arrivals in 2024**; arrivals count trips, not unique people or potential customers. The UN estimates **304 million international migrants in 2024**; that is a population stock, not a count of people seeking an app. [UN Tourism](https://ga.untourism.int/assets/docs/A26_4a_Current_trends_international_tourism_En_0.pdf) · [UN migration](https://www.un.org/en/global-issues/migration/).

One commercial research firm estimates the **global online language-learning market at $24.39 billion in 2026**, reaching **$50.82 billion in 2031**, with a projected **15.83% CAGR**. This is an external forecast, not audited EAVES revenue, and the broad market includes services and customers EAVES may never reach. [Mordor Intelligence](https://www.mordorintelligence.com/industry-reports/online-language-learning-market).

| Market layer | Definition and pitch-ready working estimate |
|---|---|
| **TAM — total addressable market** | Broad global online language-learning spending: **$24.39bn in 2026** as the cited third-party market proxy. It is not EAVES's forecast; translation, travel and learning markets overlap and must not simply be added. |
| **SAM — serviceable available market** | **Illustrative scenario, not researched market size:** 1,000,000 reachable potential learners in initial supported language/geography segments × an assumed $12 annual organisation-funded value per learner = **$12m/year**. Validate audience size, eligibility, budgets and willingness to pay before presenting as an estimate. |
| **SOM — serviceable obtainable market** | **Illustrative three-year scenario, not a target or forecast:** 5,000 of those learners served through partners × the same assumed $12/year = **$60,000/year** in potential partner revenue. This is 0.5% of the assumed SAM learners and excludes costs, churn and sales friction. There are no signed contracts or observed conversions supporting it. |

The illustrative SAM and SOM describe a possible **organisation-funded** model, not a charge to existing users or a promise of revenue. Both are nested within the assumed SAM; the commercial market proxy and the bottom-up scenario use different methodologies, so they should not be added. Rework the figures with actual target geographies, language pairs, distribution access, verified budgets and cohort data.

**Early adopters:** Indian-language learners and travellers; students moving between regions; universities and community organisations supporting multilingual newcomers; travel, hospitality and workforce programmes. Start with a narrow geography and language pair, measure whether users complete an encounter-to-practice loop, and expand only when translation quality and distribution are credible.

### 07. Business model

**Current position:** The project rules state that EAVES is free to use, with no sign-up and no analytics; no current revenue, subscription, paying customer or approved pricing is evidenced. Provider use is metered and the shared gateway has limits. Nothing in this section authorises charging, spending or publishing.

**Possible future model for owner consideration:** preserve free public core access and explore organisation-funded pilots, grants or sponsorships that pay for deployment, support, accessibility work and responsible AI usage. Possible, uncommitted options include institutional licensing for universities or employers, optional managed integrations, and usage-based service agreements with organisations. Consumer subscriptions or a freemium tier would change the current free-access promise and require explicit owner approval and user research; no price is approved.

| Opportunity | Potential buyer / partner | What to validate |
|---|---|---|
| Education and newcomer programmes | Universities, libraries, NGOs and local support organisations | Whether staff and learners need the workflow, accessibility, privacy and measurable outcomes; procurement and support costs. |
| Travel and hospitality | Tourism boards, hotels and travel platforms | Whether a place-based language guide increases successful guest interactions; avoid implying endorsement. |
| Workforce language support | Employers and training providers | Language quality, consent, data terms, practical ROI and integrations. |
| Grants or sponsorship | Public-interest funders and language-access organisations | Funding terms, independence, sustainable service costs and continued free public access. |
| Infrastructure partnerships | Sarvam and mapping, accessibility or education providers | API terms, availability, cost and integration support. These are ideas, not announced agreements. |

**Acquisition hypothesis:** demonstrate practical situations through short tutorials and community-led workshops; invite feedback from language teachers, student associations and migrant-support organisations; use share cards and relevant product communities only with consent. Track acquisition and retention only if the owner approves a privacy-respecting approach consistent with the current no-analytics rule. Use opt-in interviews and voluntary feedback as a first evidence source.

### 08. Competitive advantage

**USP:** EAVES connects an immediate real-world encounter—something heard, seen or read—to a saved, personalised practice journey, with a particular focus on Sarvam-powered Indian-language workflows and accessible entry without an account.

**Direct competitors:** Google Translate, Microsoft Translator and other translation tools compete for immediate understanding; Duolingo, Babbel and other language-learning products compete for practice time. **Indirect alternatives:** search engines, human interpreters, language classes, phrasebooks, friends and general-purpose AI assistants. Many competitors combine translation, speech and learning: the pitch is the **particular connected workflow**, not a claim that the individual features are unique.

**Potential moat, not yet established:** a thoughtfully designed encounter-to-practice loop; local user-controlled corrections and learning history; strong Indian-language experiences; and trusted partnerships with educators, language communities and organisations. These are hypotheses: competitors can build similar functions, and durable advantage requires validated user outcomes, quality, distribution and trust. Personal data is not assumed to be a shared proprietary training asset.

**Why choose EAVES:** practical contexts, learning that grows from a user's own encounters, offline phrase practice, place and sign exploration, and a free entry point. Google Translate offers mature live and offline translation; Duolingo offers established structured courses. No measured superiority in accuracy, speed, learning outcomes or retention has been established. See the comparison in section 10.

### 09. Traction and future roadmap

**What exists:** The local checkout contains a functioning multi-module prototype/MVP, public deployment configuration, a test suite and model evaluation artifacts. The README reports live demonstrations and checks through 26 December 2026, including speech, scanning, documents and community. These checks are project-reported and were not rerun for this document. Five demonstration accounts contain invented profiles and simulated records; they are not users, feedback, adoption or traction.

**Validation gap:** No independently verified active-user count, retention, revenue, signed partnership, formal customer feedback, native-speaker review of the packs, or comparative learning study is documented in the materials reviewed. Two historical read-only reviews were reported on 25 December; subsequent work has not had a second review. Present these gaps openly.

**Proposed near-term milestones, subject to owner approval and resources:**

1. Recheck the current deployed build, core onboarding, Scan → place suggestion → map → practice flow, accessibility and provider limits across representative devices.
2. Recruit consenting early users and language experts for structured usability and native-speaker content reviews, including Deaf signers for the sign experience; record corrections and avoid unsupported claims.
3. Improve place inference and uncertainty explanations, document/OCR recovery and offline fallbacks; run a fresh security and privacy review of changes added since the earlier reviews.
4. Test a small organisational pilot and document costs per completed interaction, with explicit consent and an agreed privacy approach. Measure activation, repeat use and delayed recall only with an owner-approved method.

**Proposed longer-term direction:** expand reviewed language coverage and accessibility; assess reliable multilingual conversation and document workflows; develop consent-based partnerships and a sustainable funding model; evaluate learning with controlled studies and publish limitations. These are proposals, not committed releases, funded plans or evidence of future performance.

## 13. Close

**The world speaks in many languages. EAVES helps make the next conversation a little less unfamiliar—and gives you a way to practise what mattered after it ends.**

### Evidence and project references

- [Project README](README.md), [architecture](docs/ARCHITECTURE.md), [research](docs/RESEARCH.md), [privacy](PRIVACY.md), [costs](docs/COSTS.md).
- [Language identification metrics](training/identify-metrics.json), [sign model metrics](training/signs-metrics.json), [learning logic](src/core/learn.ts), [coach](src/core/coach.ts), [gateway](worker/gateway.ts).
- [Sarvam API documentation](https://docs.sarvam.ai/api/getting-started/welcome); [UNESCO multilingual education context](https://articles.unesco.org/sites/default/files/medias/fichiers/2025/09/ild-2025-factsheet.pdf).




