import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ tts: vi.fn(), kept: vi.fn(), store: vi.fn(), sayMine: vi.fn() }))
vi.mock('../src/providers/sarvam', () => ({ tts: mocks.tts }))
vi.mock('../src/features/speechStore', () => ({ kept: mocks.kept, store: mocks.store }))
vi.mock('../src/features/myVoice', () => ({ canMine: () => false, ownMade: () => '', sayMine: mocks.sayMine }))
vi.mock('../src/features/tracks', () => ({ playTrack: vi.fn() }))

import { speechOf } from '../src/features/useSay'

beforeEach(() => { vi.clearAllMocks(); mocks.kept.mockResolvedValue('') })

it('shares an in-flight speech request for identical audio', async () => {
  let finish!: (value: string) => void
  mocks.tts.mockImplementation(() => new Promise<string>(resolve => { finish = resolve }))
  const track = speechOf('Bonjour à tous', 'fr', true, '')
  const first = track.load(), second = track.load()
  await vi.waitFor(() => expect(mocks.tts).toHaveBeenCalledTimes(1))
  finish('UklGRg==')
  expect(await first).toEqual(await second)
  expect(mocks.tts).toHaveBeenCalledWith('Bonjour à tous', 'fr', '', expect.any(String), expect.any(Function))
})

it('does not read or write persistent audio for private read-aloud text', async () => {
  mocks.tts.mockResolvedValue('UklGRg==')
  await speechOf('A private passage', 'fr', true, '', false, true).load()
  expect(mocks.kept).not.toHaveBeenCalled()
  expect(mocks.store).not.toHaveBeenCalled()
})
