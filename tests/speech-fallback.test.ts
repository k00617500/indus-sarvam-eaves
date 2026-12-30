import { afterEach, describe, expect, it, vi } from 'vitest'
import { handle } from '../worker/gateway'
import { clip } from '../worker/clip'
import { wakeAll } from '../worker/backup'

afterEach(() => { wakeAll(); vi.unstubAllEnvs(); vi.unstubAllGlobals() })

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

it('moves to another voice model when every key has used up the first one', async () => {
  vi.stubEnv('GEMINI_KEY', 'only-key')
  for (const n of [1, 2, 3, 4]) vi.stubEnv('GEMINI_VOICE_KEY_' + n, '')
  const fetcher = vi.fn(async (url: string | URL | Request) => String(url).includes('3.8-flash-lite-tts') ? Response.json({ error: { details: [{ violations: [{ quotaId: 'GenerateRequestsPerDay' }] }] } }, { status: 429 }) : sound())
  vi.stubGlobal('fetch', fetcher)
  const take = vi.fn().mockResolvedValue('ok')
  expect((await handle(request('Bonjour.', 'fr'), take)).status).toBe(200)
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(take).toHaveBeenCalledTimes(1)
})

it('reads English with Sarvam first and with the backup when Sarvam fails', async () => {
  vi.stubEnv('SARVAM_KEY', 'test-sarvam'); vi.stubEnv('GEMINI_KEY', 'test-gemini')
  let up = true
  const fetcher = vi.fn(async (url: string | URL | Request, _init?: RequestInit) => String(url).includes('sarvam.ai') ? up ? Response.json({ audios: ['UklGRg=='] }) : new Response('', { status: 500 }) : sound())
  vi.stubGlobal('fetch', fetcher)
  expect((await handle(request('Good morning.', 'en'), async () => 'ok')).status).toBe(200)
  expect(fetcher).toHaveBeenCalledOnce()
  expect(JSON.parse(fetcher.mock.calls[0]![1]!.body as string)).toMatchObject({ language_code: 'en-IN' })
  up = false
  expect((await handle(request('Good morning.', 'en'), async () => 'ok')).status).toBe(200)
  expect(String(fetcher.mock.calls.at(-1)![0])).toContain('generativelanguage')
})

it('tries the next Sarvam key when one is refused', async () => {
  vi.stubEnv('SARVAM_VOICE_KEY', 'spent'); vi.stubEnv('SARVAM_KEY', 'fresh')
  vi.stubGlobal('fetch', vi.fn(async (_url: string | URL | Request, init?: RequestInit) => (init!.headers as Record<string, string>)['api-subscription-key'] === 'fresh' ? Response.json({ audios: ['UklGRg=='] }) : new Response('', { status: 402 })))
  expect((await handle(request('नमस्ते', 'hi-IN'), async () => 'ok')).status).toBe(200)
})

describe('clips of built-in lines', () => {
  const ask = (q: string, eaves = '1') => clip(new Request('https://eaves.test/api/gateway?path=clip&' + q, { headers: { 'x-eaves': eaves, host: 'eaves.test' } }), async () => 'ok')
  it('sends cacheable sound for an episode line in the voice of its speaker', async () => {
    vi.stubEnv('SARVAM_KEY', 'test-sarvam')
    const fetcher = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => Response.json({ audios: ['UklGRg=='] }))
    vi.stubGlobal('fetch', fetcher)
    const reply = await ask('k=e&i=0&n=1&l=hi-IN&v=rohan')
    expect(reply.headers.get('content-type')).toBe('audio/wav')
    expect(reply.headers.get('cache-control')).toContain('s-maxage')
    expect(JSON.parse(fetcher.mock.calls[0]![1]!.body as string)).toMatchObject({ speaker: 'rohan', language_code: 'hi-IN' })
  })
  it('keeps a stand-in voice for minutes only', async () => {
    vi.stubEnv('SARVAM_KEY', 'test-sarvam'); vi.stubEnv('GEMINI_KEY', 'test-gemini')
    vi.stubGlobal('fetch', vi.fn(async (url: string | URL | Request) => String(url).includes('sarvam.ai') ? new Response('', { status: 500 }) : sound()))
    for (const l of ['en', 'en-IN', 'hi-IN']) expect((await ask('k=e&i=0&n=1&l=' + l)).headers.get('cache-control')).toContain('s-maxage=300')
  })
  it('refuses free text, unknown lines and pages that are not Eaves', async () => {
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher); vi.stubEnv('SARVAM_KEY', 'test-sarvam')
    for (const q of ['k=e&i=99&n=1&l=hi-IN', 'k=e&i=0&n=1&l=xx', 'k=p&i=__proto__&l=fr', 'k=e&i=00&n=1&l=fr', 'k=e&i=%30&n=1&l=fr', 'k=e&n=1&i=0&l=fr', 'k=e&i=0&i=0&n=1&l=fr', 'k=e&i=0&n=1&l=fr&v=nobody', 'k=e&i=0&n=1&l=fr&input=hello']) {
      const reply = await ask(q)
      expect(reply.ok).toBe(false)
      expect(reply.headers.get('cache-control')).toBe('no-store')
    }
    expect((await ask('k=e&i=0&n=1&l=hi-IN', '')).status).toBe(405)
    expect(fetcher).not.toHaveBeenCalled()
  })
})

it('moves on from an expired Gemini key, which Google reports as a bad request', async () => {
  vi.stubEnv('GEMINI_KEY', 'expired'); vi.stubEnv('GEMINI_VOICE_KEY_1', 'fresh')
  const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => (init!.headers as Record<string, string>)['x-goog-api-key'] === 'fresh' ? sound() : Response.json({ error: { details: [{ reason: 'API_KEY_INVALID' }] } }, { status: 400 }))
  vi.stubGlobal('fetch', fetcher)
  const take = vi.fn().mockResolvedValue('ok')
  expect((await handle(request('Bonjour.', 'fr'), take)).status).toBe(200)
  expect(take).toHaveBeenCalledTimes(1)
})
