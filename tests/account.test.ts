import { beforeEach, expect, it, vi } from 'vitest'
import { EMPTY, parseData } from '../src/core/data'
import { LEVELS } from '../src/core/ladder'

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }
beforeEach(() => { vi.resetModules(); vi.stubGlobal('sessionStorage', store()); vi.stubGlobal('localStorage', store()) })

it('keeps one page load on one account, whatever changes underneath it', async () => {
  sessionStorage.setItem('eaves-account', '1234')
  const { demoAccount } = await import('../src/platform/account.web')
  sessionStorage.removeItem('eaves-account')
  expect(demoAccount()).toBe('1234')
})

it('does not take the account from storage shared between tabs', async () => {
  localStorage.setItem('eaves-account', '1234')
  expect((await import('../src/platform/account.web')).demoAccount()).toBe('')
})

it('opens a demo at the app’s own base, from any page', async () => {
  const assign = vi.fn()
  vi.stubGlobal('location', { pathname: '/onboarding', assign })
  ;(await import('../src/platform/account.web')).enterDemo('1234')
  expect(assign).toHaveBeenCalledWith('/app')
})

it('keeps the climb after the last level', () => {
  const data = { ...EMPTY, ladder: { es: { level: LEVELS, xp: 900, stars: { [LEVELS]: 3 } } } }
  expect(parseData(JSON.stringify(data))?.ladder.es?.level).toBe(LEVELS)
})

it('signs out to the landing page and clears the open PIN session', async () => {
  const replace = vi.fn()
  vi.stubGlobal('location', { replace })
  sessionStorage.setItem('eaves-open', '1234')
  sessionStorage.setItem('eaves-account', '1234')
  ;(await import('../src/platform/account.web')).leaveDemo()
  expect(replace).toHaveBeenCalledWith('/')
  expect(sessionStorage.getItem('eaves-open')).toBeNull()
  expect(sessionStorage.getItem('eaves-account')).toBeNull()
})
