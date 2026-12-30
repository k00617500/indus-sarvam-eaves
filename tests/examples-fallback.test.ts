import { afterEach, expect, it, vi } from 'vitest'
import { processText } from '../worker/convert'

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

it('uses the second provider for examples after the first fails and quota is reserved', async () => {
  vi.stubEnv('GEMINI_KEY', 'test-gemini')
  vi.stubEnv('SARVAM_LLM_KEY', 'test-sarvam')
  const lines = Array.from({ length: 4 }, (_, i) => ({ native: `Ciao ${i}`, roman: `Ciao ${i}`, meaning: `Hello ${i}` }))
  const fetcher = vi.fn(async (url: string | URL | Request) => String(url).includes('generativelanguage')
    ? new Response('', { status: 503 })
    : new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ lines }) } }] }), { status: 200 }))
  vi.stubGlobal('fetch', fetcher)
  const reserve = vi.fn(async () => 'ok' as const)
  expect(await processText('/examples', { from: 'en', to: 'it', topic: 'greet', level: '1' }, reserve)).toEqual({ lines })
  expect(reserve).toHaveBeenCalledTimes(1)
  // An overloaded server did no work, so it is asked once more before the next provider.
  expect(fetcher).toHaveBeenCalledTimes(3)
})

it('does not call the fallback provider when the extra request is over quota', async () => {
  vi.stubEnv('GEMINI_KEY', 'test-gemini')
  vi.stubEnv('SARVAM_LLM_KEY', 'test-sarvam')
  const fetcher = vi.fn(async (_url: unknown) => new Response('', { status: 503 }))
  vi.stubGlobal('fetch', fetcher)
  await expect(processText('/examples', { from: 'en', to: 'it', topic: 'greet', level: '1' }, async () => 'day')).rejects.toThrow()
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(fetcher.mock.calls.every(([url]: unknown[]) => String(url).includes('generativelanguage'))).toBe(true)
})
