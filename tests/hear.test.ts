import { afterEach, expect, it, vi } from 'vitest'
import { EMERGENCY, EXTRA, SIGNS, SITUATIONS } from '../src/content/guide'
import { PHRASES } from '../src/content/phrases'
import { rank } from '../src/platform/places'
import { handle, passFor } from '../worker/gateway'
import { cutWav } from '../worker/wav'

/** Mono 16-bit speech-shaped silence. */
function wav(seconds: number) {
  const size = seconds * 32_000, v = new DataView(new ArrayBuffer(44 + size)), put = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  put(0, 'RIFF'); v.setUint32(4, 36 + size, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, 16_000, true); v.setUint32(28, 32_000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, size, true)
  return new Uint8Array(v.buffer)
}
const hear = async (seconds: number, take = async (_: string, _units?: number) => 'ok' as const) => {
  const form = new FormData(); form.set('file', new File([wav(seconds)], 'a.wav', { type: 'audio/wav' })); form.set('language_code', 'unknown')
  const made = new Request('https://eaves.test/api/gateway?path=hear', { method: 'POST', body: form }), body = await made.arrayBuffer()
  return handle(new Request(made.url, { method: 'POST', headers: { 'content-type': made.headers.get('content-type')!, 'x-eaves': '1', 'content-length': String(body.byteLength) }, body }), take)
}
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

it('cuts a long recording into parts that together last as long as the original', () => {
  const parts = cutWav(wav(65), 28)!
  expect(parts).toHaveLength(3)
  expect(parts.reduce((n, p) => n + p.length - 44, 0)).toBe(65 * 32_000)
})
it('asks both services at once, counts every part, and survives one failing', async () => {
  vi.stubEnv('SARVAM_KEY', 's'); vi.stubEnv('GEMINI_KEY', 'g')
  const heard = { transcript: 'Magandang umaga', roman: '', english: 'Good morning', languages: [{ code: 'tl', confidence: .9 }], segments: [] }
  let sarvam = 0, units = 0
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.includes('sarvam')) { sarvam++; return Response.json({ transcript: 'magandang umaga', language_code: 'en-IN', language_probability: .8 }) }
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(heard) }] } }] })
  })
  const out = await (await hear(40, async (_, n) => { units = n ?? 0; return 'ok' })).json() as { sarvam: { code: string }; gemini: typeof heard }
  expect([sarvam, units, out.sarvam.code, out.gemini.languages[0]!.code]).toEqual([2, 3, 'en-IN', 'tl'])
  vi.stubGlobal('fetch', async (url: string) => url.includes('sarvam') ? new Response('', { status: 500 }) : Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(heard) }] } }] }))
  expect(await (await hear(2)).json()).toMatchObject({ sarvam: null, gemini: { transcript: 'Magandang umaga' } })
  vi.stubGlobal('fetch', async () => new Response('', { status: 500 }))
  expect((await hear(2)).status).toBe(502)
})
it('never says a voice was enrolled unless the provider returned a key', async () => {
  vi.stubEnv('GEMINI_KEY', 'g')
  const b64 = Buffer.from(wav(3)).toString('base64'), body = JSON.stringify({ sample: b64, consent: b64 })
  vi.stubGlobal('fetch', async () => Response.json({}))
  const out = await handle(new Request('https://eaves.test/api/gateway?path=enrol', { method: 'POST', headers: { 'x-eaves': '1', 'content-length': String(body.length) }, body }), async () => 'ok')
  expect(out.status).toBe(502)
})
it('copies a voice only after Google accepted the consent for that same recording', async () => {
  vi.stubEnv('GEMINI_KEY', 'g'); vi.stubEnv('SARVAM_KEY', 's')
  const mine = Buffer.from(wav(3)).toString('base64'), other = Buffer.from(wav(4)).toString('base64')
  let cloned = 0, spent = 0
  vi.stubGlobal('fetch', async (url: string) => { if (url.includes('sarvam')) { cloned++; return Response.json({ audio_b64: 'UklGR' }) } return Response.json({ key: 'voicekey_1' }) })
  const call = (path: string, data: object) => { const body = JSON.stringify(data); return handle(new Request('https://eaves.test/api/gateway?path=' + path, { method: 'POST', headers: { 'x-eaves': '1', 'content-length': String(body.length) }, body }), async () => { spent++; return 'ok' }) }
  const ask = (sample: string, pass?: string, voice = '') => call('my-voice', { input: 'Hi', to: 'en-IN', sample, voice, ...(pass === undefined ? {} : { pass }) })
  for (const pass of [undefined, '', 'x', `${Date.now() + 1e9}.${'0'.repeat(64)}`, passFor(other, ''), passFor(mine, 'voicekey_1'), passFor(mine, '', Date.now() - 8 * 86_400_000)]) expect((await ask(mine, pass)).status).toBe(403)
  expect((await call('my-voice', { input: 'Hi', to: 'tl', sample: mine, voice: 'voicekey_1' })).status).toBe(403)
  expect([cloned, spent]).toEqual([0, 0])
  const { pass } = await (await call('enrol', { sample: mine, consent: mine })).json() as { pass: string }
  expect((await ask(mine, pass, 'voicekey_1')).status).toBe(200)
  expect((await ask(other, pass, 'voicekey_1')).status).toBe(403)
  vi.stubGlobal('fetch', async () => new Response('', { status: 400 }))
  expect(await (await call('enrol', { sample: mine, consent: other })).json()).not.toHaveProperty('pass')
  vi.stubGlobal('fetch', async () => new Response('requires Paid Quota Tier 1', { status: 403 }))
  expect(await (await call('enrol', { sample: mine, consent: mine })).json()).toEqual({ reason: 'plan' })
})
it('has only real phrase ids and complete signs in the offline guide', () => {
  const ids = new Set(PHRASES.map(p => p.id))
  expect([...SITUATIONS.flatMap(s => [...s.say, ...s.hear]), ...Object.values(EXTRA).flatMap(x => Object.keys(x))].filter(id => !ids.has(id))).toEqual([])
  expect(Object.values(SIGNS).flatMap(s => Object.values(s)).every(Boolean)).toBe(true)
  expect(SITUATIONS).toHaveLength(10); expect(EMERGENCY.length).toBeGreaterThan(15)
})
it('leaves Google out in Europe unless the key is on a paid plan', async () => {
  vi.stubEnv('GEMINI_KEY', 'g'); vi.stubEnv('SARVAM_KEY', 's')
  let google = 0
  vi.stubGlobal('fetch', async (url: string) => { if (url.includes('google')) google++; return new Response('', { status: 500 }) })
  const say = (country: string) => { const body = JSON.stringify({ input: 'Hi', to: 'ja' }); return handle(new Request('https://eaves.test/api/gateway?path=text-to-speech', { method: 'POST', headers: { 'x-eaves': '1', 'content-length': String(body.length), 'x-vercel-ip-country': country }, body }), async () => 'ok') }
  expect(await (await say('DE')).json()).toEqual({ reason: 'region' }); expect(google).toBe(0)
  await say('PH'); expect(google).toBeGreaterThan(0)
  google = 0; vi.stubEnv('GEMINI_PAID', '1'); await say('DE'); expect(google).toBeGreaterThan(0)
})
it('lists the park people mean before a hotel named after it', () => {
  const row = (name: string, category: string, importance: number) => ({ lat: '0', lon: '0', name, display_name: name + ', Manila', category, importance })
  const rows = [row('Rizal Park Hotel', 'tourism', .233), row('Flag Pole', 'man_made', .229), row('Rizal Park', 'leisure', .08006), row('Parque Rizal', 'leisure', .08008), row('Dancing Fountain', 'amenity', .107)]
  expect(rank('Parque Rizal, Manila', rows)[0]!.category).toBe('leisure')
  expect(rank('Rizal Park, Manila', rows).map(r => r.name).slice(0, 2)).toEqual(['Parque Rizal', 'Rizal Park'])
})
