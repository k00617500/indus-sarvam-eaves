# Decisions

- Owner: the reference images lead the look (25 Dec 2026). Dark first, with a light appearance.
- Nothing is published before the owner sees the local preview.
- Offline reading uses PaddleOCR (PP-OCRv5 and v6) for Latin, Chinese, Japanese, Korean, Arabic, Cyrillic, Thai, Greek, Hindi, Marathi and Tamil, and Tesseract for the other Indian scripts. Both run in the browser, so no photo leaves it. Vercel passes the PaddleOCR model files on from their official server, and the app checks each file's SHA-256 before use.
- Google's hand tracker sends usage logs by default. The build switches that off, and stops if the code it changes is no longer there.
- No on-device speech recognition yet: a browser Whisper model is large and unmeasured for these languages. Without a key, Listen says so.
- No map tiles: a searchable city list and one optional GPS fix.
- Scene choice forces the weakest scene every third episode so easy ones cannot crowd it out.
