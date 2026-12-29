import { afterEach, expect, it, vi } from 'vitest'
import { handle } from '../worker/gateway'

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

function request(text: string, language: string) {
  const body = JSON.stringify({ input: text, to: language })
  return new Request('https://eaves.test/api/gateway?path=text-to-speech', {
    method: 'POST', headers: { 'x-eaves': '1', 'content-length': String(Buffer.byteLength(body)) }, body,
  })
}
const sound = () => Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: 'UklGRg==' } }] } }] })

it('uses the configured backup after Sarvam speech fails and counts the extra call', async () => {
  vi.stubEnv('SARVAM_KEY', 'test-sarvam')
  vi.stubEnv('GEMINI_KEY', 'test-gemini')
  const fetcher = vi.fn(async (url: string | URL | Request, _init?: RequestInit) => String(url).includes('sarvam.ai') ? new Response('', { status: 503 }) : sound())
  vi.stubGlobal('fetch', fetcher)
  const take = vi.fn().mockResolvedValue('ok')
  const text = 'नमस्ते'
  const response = await handle(request(text, 'hi-IN'), take)
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ audios: ['UklGRg=='] })
  expect(take).toHaveBeenCalledTimes(2)
  const body = JSON.parse((fetcher.mock.calls[1]![1] as RequestInit).body as string)
  expect(body.contents).toEqual([{ role: 'user', parts: [{ text }] }])
})

it('uses a Gemini voice when no Sarvam key is configured', async () => {
  for (const name of ['SARVAM_KEY', 'SARVAM_API_KEY', 'SARVAM_VOICE_KEY']) vi.stubEnv(name, '')
  vi.stubEnv('GEMINI_KEY', 'test-gemini')
  const fetcher = vi.fn(async () => sound())
  vi.stubGlobal('fetch', fetcher)
  const response = await handle(request('नमस्ते', 'hi-IN'), async () => 'ok')
  expect(response.status).toBe(200)
  expect(fetcher).toHaveBeenCalledTimes(1)
})

it('reports a provider limit instead of claiming the language has no voice', async () => {
  vi.stubEnv('SARVAM_KEY', 'test-sarvam')
  vi.stubEnv('GEMINI_KEY', 'test-gemini')
  vi.stubEnv('ELEVENLABS_KEY', '')
  vi.stubEnv('ELEVENLABS_API_KEY', '')
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 429 })))
  const response = await handle(request('Bonjour.', 'fr'), async () => 'ok')
  expect(response.status).toBe(429)
  expect(await response.json()).toEqual({ reason: 'voice_rate' })
})
