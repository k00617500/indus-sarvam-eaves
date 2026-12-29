import { afterEach, expect, it, vi } from 'vitest'

vi.mock('../worker/backup', () => ({ askGemini: vi.fn().mockRejectedValue(new Error('offline')) }))
import { processText } from '../worker/convert'

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

it('uses the alternate provider when episode generation fails', async () => {
  vi.stubEnv('SARVAM_KEY', 'test-key')
  const turns = Array.from({ length: 12 }, (_, i) => `${i % 2 ? 'T' : 'H'}: A short line ${i}.`)
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ turns }) } }] }) })))
  const reserve = vi.fn().mockResolvedValue('ok')
  const result = await processText('/episode', { from:'en', to:'fr', topic:'A seat on the train', level:'A1' }, reserve)
  expect(reserve).toHaveBeenCalledOnce()
  expect(result).toMatchObject({ turns: turns.map(line => line.slice(3)), languages: Array.from({ length: 12 }, (_, i) => i % 2 ? 'fr' : 'en') })
})
