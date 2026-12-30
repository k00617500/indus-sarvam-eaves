import { afterEach, expect, it, vi } from 'vitest'
import { speakBeyond, wakeAll } from '../worker/backup'

afterEach(() => { wakeAll(); vi.unstubAllEnvs(); vi.unstubAllGlobals() })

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

it('tries configured voice backups after a quota response without counting the refusals', async () => {
  vi.stubEnv('GEMINI_KEY', 'test-primary')
  vi.stubEnv('GEMINI_VOICE_KEY_1', 'test-backup-one')
  vi.stubEnv('GEMINI_VOICE_KEY_2', 'test-backup-two')
  vi.stubEnv('GEMINI_VOICE_KEY_3', '')
  vi.stubEnv('GEMINI_VOICE_KEY_4', '')
  const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const key = (init?.headers as Record<string, string>)['x-goog-api-key']
    return key === 'test-backup-two' ? new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: 'UklGRg==' } }] } }] }), { status: 200 }) : new Response('', { status: 429 })
  })
  vi.stubGlobal('fetch', fetcher)
  const reserve = vi.fn().mockResolvedValue(undefined)
  const result = await speakBeyond('Bonjour.', 'fr', reserve)
  expect(result.audios).toEqual(['UklGRg=='])
  expect(fetcher).toHaveBeenCalledTimes(3)
  expect(reserve).not.toHaveBeenCalled()
  // The two keys that refused are left alone the next time.
  await speakBeyond('Bonjour.', 'fr', reserve)
  expect(fetcher).toHaveBeenCalledTimes(4)
  for (const [, init] of fetcher.mock.calls) expect(JSON.parse(init!.body as string).contents).toEqual([{ role: 'user', parts: [{ text: 'Bonjour.' }] }])
})
