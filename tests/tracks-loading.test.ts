import { expect, it, vi } from 'vitest'

const engine = vi.hoisted(() => ({ load: vi.fn(async () => {}), loadDevice: vi.fn(async () => true), play: vi.fn(async () => {}), pause: vi.fn(), seek: vi.fn(), rate: vi.fn(), loop: vi.fn(), stop: vi.fn() }))
vi.mock('../src/platform/player', () => ({ makeEngine: () => engine }))

import { player, playTrack } from '../src/features/tracks'

it('does not play a response that arrives after loading was cancelled', async () => {
  let finish!: (value: { sound: { base64: string } }) => void
  const loading = playTrack({ id: 'slow-test', title: 'Test', load: () => new Promise(resolve => { finish = resolve }) })
  player.stop('slow-test')
  finish({ sound: { base64: 'UklGRg==' } })
  await loading
  expect(engine.load).not.toHaveBeenCalled()
  expect(engine.play).not.toHaveBeenCalled()
})
