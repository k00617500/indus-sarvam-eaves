import { afterEach, expect, it, vi } from 'vitest'
import { speakBeyond } from '../worker/backup'

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

it('sends only the requested spoken text to the fallback voice model', async () => {
  vi.stubEnv('GEMINI_KEY', 'test-key')
  const fetcher = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: 'UklGRg==' } }] } }] }), { status: 200 }))
  vi.stubGlobal('fetch', fetcher)
  const text = 'Bonjour, comment puis-je payer ?'
  await speakBeyond(text, 'fr', undefined, undefined, 'FR')
  const options = fetcher.mock.calls[0]![1] as RequestInit
  const body = JSON.parse(options.body as string)
  expect(body.contents).toEqual([{ role: 'user', parts: [{ text }] }])
})
