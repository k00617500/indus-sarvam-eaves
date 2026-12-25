/** Reading signs on the device is web only for now; the native app says so instead of guessing. */
export const ocrSupported = false
export const OCR_PACKS: Record<string, { file: string; mb: number }> = {}
export async function rotate(uri: string, _turns: number) { return uri }
export async function readText(_uri: string, _pack: string, _onProgress: (p: number) => void, _signal: AbortSignal): Promise<{ text: string; confidence: number; box?: number[] }> {
  throw new Error('Reading signs is not available in the phone app yet. Use the web app, or type the words.')
}
