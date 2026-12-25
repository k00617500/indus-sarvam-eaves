import { afterEach, describe, expect, it, vi } from 'vitest'
// @ts-expect-error plain JavaScript Worker
import worker, { PER_DAY, PER_MINUTE, Quota } from '../worker/index.js'

const env = () => {
  const store = new Map<string, unknown>()
  const quota = new Quota({ storage: { get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => void store.set(k, v) } })
  return { SARVAM_API_KEY: 'test-key', ASSETS: { fetch: async () => new Response('page') }, QUOTA: { idFromName: () => 'all', get: () => ({ fetch: (u: string) => quota.fetch(new Request(u)) }) } }
}
const call = (e: ReturnType<typeof env>, ip = '1', path = '/translate', origin = 'https://eaves.example', body = '{}') =>
  worker.fetch(new Request('https://eaves.example/api/sarvam' + path, { method: 'POST', headers: { origin, 'cf-connecting-ip': ip }, body }), e)
const upstream = () => { const f = vi.fn(async (..._: unknown[]) => Response.json({ ok: 1 })); vi.stubGlobal('fetch', f); return f }

describe('shared Sarvam access', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('adds the key on the server and never sends it back', async () => {
    const f = upstream(), res = await call(env())
    expect((f.mock.calls[0]![1] as { headers: Record<string, string> }).headers['api-subscription-key']).toBe('test-key')
    expect(await res.text() + JSON.stringify([...res.headers])).not.toContain('test-key')
  })
  it('refuses other sites and other paths', async () => {
    const f = upstream(), e = env()
    expect((await call(e, '1', '/translate', 'https://evil.example')).status).toBe(403)
    expect((await call(e, '1', '/doc-digitization/job/v1')).status).toBe(404)
    expect((await call(e, '1', '/translate', 'http://localhost')).status).toBe(200)
    expect(f).toHaveBeenCalledTimes(1)
  })
  it('caps each visitor per minute and everyone per day', async () => {
    upstream()
    const e = env()
    for (let i = 0; i < PER_MINUTE; i++) expect((await call(e, 'a')).status).toBe(200)
    expect((await call(e, 'a')).status).toBe(429)
    for (let i = PER_MINUTE; i < PER_DAY; i++) expect((await call(e, 'v' + i)).status).toBe(200)
    expect((await call(e, 'new')).status).toBe(429)
  })
  it('fixes the chat model and answer length', async () => {
    const f = upstream()
    await call(env(), '1', '/v2/chat/completions', undefined, JSON.stringify({ model: 'other', max_tokens: 99999 }))
    expect(JSON.parse((f.mock.calls[0]![1] as { body: string }).body)).toMatchObject({ model: 'sarvam-105b', max_tokens: 1500 })
  })
})
