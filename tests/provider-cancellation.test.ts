import { afterEach, expect, it, vi } from 'vitest'
import { see } from '../src/providers/sarvam'

afterEach(() => vi.unstubAllGlobals())

it('cancels a scan while the response body is still arriving', async () => {
  let bodyStarted!: () => void
  const started = new Promise<void>(resolve => { bodyStarted = resolve })
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => ({
    ok: true,
    json: () => new Promise((_resolve, reject) => {
      init.signal!.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
      bodyStarted()
    }),
  })))
  const controller = new AbortController()
  const result = see('data:image/jpeg;base64,AA==', 'en', controller.signal)
  await started
  controller.abort()
  await expect(result).rejects.toMatchObject({ message: 'Canceled' })
})
