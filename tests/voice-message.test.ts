import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const files = new Map<string, string>(), log: string[] = []
let broken = false
vi.mock('@vercel/blob', () => {
  class BlobNotFoundError extends Error {}
  class BlobPreconditionFailedError extends Error {}
  return {
    BlobNotFoundError, BlobPreconditionFailedError,
    get: async (f: string) => { if (!files.has(f)) throw new BlobNotFoundError(); return { stream: new Response(files.get(f)!).body, blob: { etag: '"1"' } } },
    put: async (f: string, body: string) => { log.push('put ' + f); if (broken && f === 'social/talk.json') throw new Error('storage'); files.set(f, body); return { etag: '"1"' } },
    del: async (list: string | string[]) => { for (const f of [list].flat()) { log.push('del ' + f); files.delete(f) } },
  }
})

const SECRET = 'a'.repeat(48), SOUND = 'data:audio/webm;base64,AAAA'
const clips = () => [...files.keys()].filter(f => f.startsWith('social/voice/'))
async function server() { vi.resetModules(); return (await import('../api/social')).POST }
const call = (POST: (r: Request) => Promise<Response>, body: object, where = '?with=rooms') => POST(new Request('https://eaves.test/api/social' + where, { method: 'POST', headers: { 'x-eaves': '1', 'x-eaves-account': SECRET }, body: JSON.stringify(body) }))
const post = { type: 'post', room: 'lobby', voice: 3, data: SOUND }
async function joined() {
  const POST = await server()
  expect((await call(POST, { type: 'hello', handle: 'ana', animal: 'myna' }, '')).status).toBe(200)
  expect((await call(POST, { type: 'join', adult: true })).status).toBe(200)
  return POST
}
beforeEach(() => { files.clear(); log.length = 0; broken = false })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

it('stores no recording from someone who may not send it', async () => {
  const r = await call(await server(), post)
  expect(await r.json()).toEqual({ reason: 'join' })
  expect(log).toEqual([])
})
it('stores a recording that may be sent', async () => {
  expect((await call(await joined(), post)).status).toBe(200)
  expect(clips()).toHaveLength(1)
})
it('refuses a recording over the size limit, even when no length was announced', async () => {
  expect((await call(await joined(), { ...post, data: 'data:audio/webm;base64,' + 'A'.repeat(600_000) })).status).toBe(413)
  expect(clips()).toEqual([])
})
it('refuses a recording that is not plain text, which would slip past the size limit', async () => {
  expect(await (await call(await joined(), { ...post, data: [SOUND] })).json()).toEqual({ reason: 'voice' })
  expect(clips()).toEqual([])
})
it('leaves no recording behind when the message could not be saved', async () => {
  const POST = await joined()
  broken = true
  expect((await call(POST, post)).status).toBe(503)
  expect(log.some(l => l.startsWith('put social/voice/'))).toBe(true)
  expect(clips()).toEqual([])
})

/** A stand-in for the browser's recorder. */
async function recorder(mimeType: string) {
  vi.useFakeTimers()
  const off = vi.fn()
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop: off }] }) } })
  vi.stubGlobal('MediaRecorder', class { state = 'inactive'; mimeType = mimeType; ondataavailable = (_: unknown) => {}; onstop = () => {}; start() { this.state = 'recording' } stop() { this.state = 'inactive'; this.ondataavailable({ data: 'x' }); this.onstop() } })
  vi.stubGlobal('FileReader', class { result = ''; onload = () => {}; readAsDataURL(b: Blob) { this.result = `data:${mimeType || b.type};base64,eA==`; this.onload() } })
  vi.resetModules()
  const done = vi.fn()
  return { off, done, got: await (await import('../src/platform/voiceNote.web')).recordNote(30, done) }
}
it.each(['audio/webm;codecs=opus', 'audio/ogg; codecs=opus', 'audio/mp4'])('hands over %s in a form the server takes', async type => {
  const { got, done } = await recorder(type)
  vi.advanceTimersByTime(2000); got.stop(true)
  expect(done).toHaveBeenCalledWith({ data: `data:${type.split(';')[0]};base64,eA==`, seconds: 2 }, undefined, false)
})
it('marks a recording that reached the limit, so it waits for a tap', async () => {
  const { off, done } = await recorder('audio/webm')
  vi.advanceTimersByTime(30_000)
  expect(off).toHaveBeenCalled()
  expect(done).toHaveBeenCalledWith(expect.objectContaining({ seconds: 30 }), undefined, true)
})
