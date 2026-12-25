import data from '../content/ocrPacks.json'
import type { Line } from '../core/ocrLines'

/** One kind of writing the offline reader knows. `code` is set when it can only be one language. */
export interface Pack { id: string; label: string; code: string; /** The usual language, for words too short to tell. */ likely?: string; model?: string; tesseract?: string }
export const OCR_PACKS: Pack[] = data.packs
/** Reading signs on the device is web only for now; the native app says so instead of guessing. */
export const ocrSupported = false
export async function readText(_uri: string, _pack: Pack, _onProgress: (p: number) => void, _signal: AbortSignal): Promise<Line[]> {
  throw new Error('Reading signs is not available in the phone app yet. Use the web app, or type the words.')
}
