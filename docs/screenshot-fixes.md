# Eaves screenshot fixes

- **Explore** now skips map drawing when the browser cannot provide a canvas context. The language picker can still render when intersection observation is unavailable.
- **Signs** opens static letters on their completed handshape. Play still demonstrates how to form them. J and Z retain their movement.
- **Audiobook** requests the selected line again after playback fails. Browser fallback recognizes both `tl` and `fil` Tagalog voice tags. Playback requires an available provider or compatible device voice.

The exact production Explore failure and live speech-provider availability have not been independently confirmed.

## Onboarding

The three welcome screens use a globe, an Italian exit sign with its translation, and a matching Phrasebook example. Short explanations connect Scan, Listen, Practice and Phrasebook to the same station visit. The examples use vector icons and text.

Verification: TypeScript checks passed and all 190 tests passed.
