# Architecture

- `app/` Expo Router screens. `/` landing, `/onboarding`, `/app/*`, `/privacy`.
- `src/core/` pure logic with tests: learning (BKT, Thompson), language belief, noise gate, script detection, data validation.
- `src/content/phrases.ts` built-in phrase packs.
- `src/providers/sarvam.ts` the only cloud calls.
- `src/platform/` pairs of `.ts` (phone) and `.web.ts` (browser): audio, OCR, storage, key, speech, sharing.
- Storage: IndexedDB on web, SQLite key-value on phones, with a version 2 profile and a separate timeline. Posts move between devices only by explicit file export and import. The map uses Natural Earth outlines bundled by `scripts/atlas.mjs`.
