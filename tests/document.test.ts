import { afterEach, expect, it, vi } from 'vitest'
vi.mock('@vercel/blob', () => ({ get: async () => null, put: async () => ({}), BlobNotFoundError: class extends Error {}, BlobPreconditionFailedError: class extends Error {} }))
import { POST } from '../api/gateway'

const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
const ask = (path: string, input: string) => {
  const body = JSON.stringify({ input })
  return POST(new Request('https://eaves.test/api/gateway?path=' + path, { method: 'POST', headers: { 'x-eaves': '1', 'content-type': 'application/json', 'content-length': String(body.length) }, body }))
}
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

it('runs a Document AI job to the end and returns only the words, in reading order', async () => {
  vi.stubEnv('SARVAM_KEY', 'test')
  const calls: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    calls.push(url.replace('https://api.sarvam.ai/doc-ai/v1/job/', ''))
    if (url.endsWith('/parse')) return Response.json({ job_id: 'job-1234', status: 'pending' }, { status: 201 })
    if (url.endsWith('/status')) return Response.json({ status: calls.length < 3 ? 'pending' : 'completed' })
    return Response.json({ documents: [{ language: 'hi-IN', pages: [{ blocks: [{ text: '<table><tr><td>चाय</td><td>20</td></tr></table>', reading_order: 2 }, { text: 'मेनू', reading_order: 1 }] }] }] })
  })
  const reply = await ask('document', photo)
  expect(await reply.json()).toEqual({ text: 'मेनू\nचाय 20', language: 'hi-IN', clear: true })
  expect(calls).toEqual(['parse', 'job-1234/status', 'job-1234/status', 'job-1234/results'])
}, 10_000)
it('refuses anything that is not a photo and reports a failed job', async () => {
  vi.stubEnv('SARVAM_KEY', 'test')
  vi.stubGlobal('fetch', async (url: string) => url.endsWith('/parse') ? Response.json({ job_id: 'job-1234' }) : Response.json({ status: 'failed' }))
  expect((await ask('document', 'https://example.com/a.jpg')).status).toBe(400)
  expect((await ask('document', photo)).status).toBe(502)
}, 10_000)
it('asks Gemini only after Sarvam fails, and uses the key set for each job', async () => {
  vi.stubEnv('SARVAM_KEY', 'main'); vi.stubEnv('SARVAM_LLM_KEY', 'words'); vi.stubEnv('GEMINI_KEY', 'backup')
  const seen: string[] = []
  let down = true
  const good = () => Response.json({ choices: [{ message: { content: '{"translation":"こんにちは"}' } }] })
  vi.stubGlobal('fetch', async (url: string, init: { headers: Record<string, string>; body: string }) => {
    seen.push(new URL(url).host + ' ' + (init.headers['api-subscription-key'] ?? init.headers.authorization) + ' ' + JSON.parse(init.body).model)
    return url.includes('sarvam') && down ? new Response('', { status: 503 }) : good()
  })
  const world = () => { const body = JSON.stringify({ input: 'Hello', from: 'en-IN', to: 'ja' }); return POST(new Request('https://eaves.test/api/gateway?path=world', { method: 'POST', headers: { 'x-eaves': '1', 'content-length': String(body.length) }, body })) }
  expect(await (await world()).json()).toEqual({ translation: 'こんにちは', by: 'gemini' })
  down = false
  expect(await (await world()).json()).toEqual({ translation: 'こんにちは', by: 'sarvam' })
  expect(seen).toEqual(['api.sarvam.ai words sarvam-105b', 'generativelanguage.googleapis.com Bearer backup gemini-3.8-flash', 'api.sarvam.ai words sarvam-105b'])
})
