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
it('asks Sarvam first for Indian languages and Gemini first for the rest, and each covers for the other', async () => {
  vi.stubEnv('SARVAM_KEY', 'main'); vi.stubEnv('SARVAM_LLM_KEY', 'words'); vi.stubEnv('GEMINI_KEY', 'backup')
  let down = '', seen: string[] = []
  vi.stubGlobal('fetch', async (url: string, init: { headers: Record<string, string>; body: string }) => {
    seen.push(new URL(url).host + ' ' + (init.headers['api-subscription-key'] ?? init.headers.authorization) + ' ' + JSON.parse(init.body).model)
    return url.includes(down || '-') && down ? new Response('', { status: 503 }) : Response.json({ choices: [{ message: { content: '{"translation":"ok"}' } }] })
  })
  const world = async (from: string, to: string, off = '') => { down = off; seen = []; const body = JSON.stringify({ input: 'Hello', from, to }); return (await POST(new Request('https://eaves.test/api/gateway?path=world', { method: 'POST', headers: { 'x-eaves': '1', 'content-length': String(body.length) }, body }))).json() }
  const S = 'api.sarvam.ai words sarvam-105b', G = 'generativelanguage.googleapis.com Bearer backup gemini-3.5-flash-lite'
  expect(await world('en-IN', 'ja')).toEqual({ translation: 'ok', by: 'gemini' }); expect(seen).toEqual([G])
  expect(await world('en-IN', 'ja', 'googleapis')).toEqual({ translation: 'ok', by: 'sarvam' }); expect(seen).toEqual([G, G, S])
  expect(await world('en-IN', 'hi-IN', 'sarvam')).toEqual({ translation: 'ok', by: 'gemini' }); expect(seen).toEqual([S, G])
})
