import { afterEach, expect, it, vi } from 'vitest'
import { processText } from '../worker/convert'

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })
const say = (lines: string[]) => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ lines }) }] } }] })
const ask = async (strings: string[]) => JSON.parse(((await processText('/convert', { mode: 'Segments', input: JSON.stringify(strings), from: 'en', to: 'hi-IN' }, async () => 'ok')) as { text: string }).text)

it('accepts local digits and asks again only for the line that went wrong', async () => {
  vi.stubEnv('GEMINI_KEY', 'test')
  const fetcher = vi.fn().mockResolvedValueOnce(say(['कमरा १२', 'दाम 900'])).mockResolvedValueOnce(say(['दाम 500']))
  vi.stubGlobal('fetch', fetcher)
  expect(await ask(['Room 12', 'Price 500'])).toEqual(['कमरा १२', 'दाम 500'])
  expect(JSON.parse(fetcher.mock.calls[1]![1].body).contents[0].parts[0].text).not.toContain('Room 12')
})
it('keeps the original line instead of a wrong number', async () => {
  vi.stubEnv('GEMINI_KEY', 'test')
  vi.stubGlobal('fetch', vi.fn(async () => say(['दाम 900'])).mockResolvedValueOnce(say(['कमरा 12', 'दाम 900'])))
  expect(await ask(['Room 12', 'Price 500'])).toEqual(['कमरा 12', 'Price 500'])
})
it('accepts a list the model sends without the object around it', async () => {
  vi.stubEnv('GEMINI_KEY', 'test')
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ candidates: [{ content: { parts: [{ text: '["कमरा 12"]' }] } }] })))
  expect(await ask(['Room 12'])).toEqual(['कमरा 12'])
})
it('lets the numbers come in the order the other language needs', async () => {
  vi.stubEnv('GEMINI_KEY', 'test')
  vi.stubGlobal('fetch', vi.fn(async () => say(['कृपया 3 मई तक 500 रुपये दें।'])))
  expect(await ask(['Please pay 500 rupees by 3 May.'])).toEqual(['कृपया 3 मई तक 500 रुपये दें।'])
})
