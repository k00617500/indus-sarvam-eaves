import { afterEach, expect, it, vi } from 'vitest'
import { EMERGENCY, EXTRA, SIGNS, SITUATIONS } from '../src/content/guide'
import { PHRASES } from '../src/content/phrases'
import { agreed, CONSENT } from '../src/core/consent'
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
it('uses Saaras alone when it is sure, and Sarvam 105B when the words are in another language', async () => {
  vi.stubEnv('SARVAM_KEY', 's')
  const fixed = { language: 'tl', confidence: .9, transcript: 'Kumain ka na ba kanina?', roman: '', english: 'Did you eat earlier?' }
  let said: object = { transcript: 'Where is the train station, please?', language_code: 'en-IN', language_probability: .97 }, asked: string[] = [], units = 0
  vi.stubGlobal('fetch', async (url: string) => { asked.push(new URL(url).host + (url.includes('chat') ? ' chat' : ' speech')); return url.includes('chat') ? Response.json({ choices: [{ message: { content: JSON.stringify(fixed) } }] }) : Response.json(said) })
  expect(await (await hear(40, async (_, n) => { units = n ?? 0; return 'ok' })).json()).toMatchObject({ sarvam: { code: 'en-IN' }, second: null })
  expect([asked, units]).toEqual([['api.sarvam.ai speech', 'api.sarvam.ai speech'], 3])
  asked = []; said = { transcript: 'କୁମାଇନ କା ନା ବା କାନିନା', language_code: 'od-IN', language_probability: .95 }
  const out = await (await hear(2)).json() as { second: { transcript: string; languages: { code: string }[] } }
  expect([out.second.transcript, out.second.languages[0]!.code, asked.length]).toEqual([fixed.transcript, 'tl', 2])
  vi.stubGlobal('fetch', async () => new Response('', { status: 500 }))
  expect((await hear(2)).status).toBe(502)
})
it('copies a voice only after that same recording said the permission sentence', async () => {
  vi.stubEnv('SARVAM_KEY', 's')
  const mine = Buffer.from(wav(3)).toString('base64'), other = Buffer.from(wav(4)).toString('base64')
  let cloned = 0, spent = 0, said = 'Hello, what a nice day this is.'
  vi.stubGlobal('fetch', async (url: string) => { if (url.includes('clone')) { cloned++; return Response.json({ audio_b64: 'UklGR' }) } return Response.json({ transcript: said, language_code: 'en-IN' }) })
  const call = (path: string, data: object) => { const body = JSON.stringify(data); return handle(new Request('https://eaves.test/api/gateway?path=' + path, { method: 'POST', headers: { 'x-eaves': '1', 'content-length': String(body.length) }, body }), async () => { spent++; return 'ok' }) }
  const ask = (sample: string, pass?: string, to = 'en-IN') => call('my-voice', { input: 'Hi', to, sample, ...(pass === undefined ? {} : { pass }) })
  for (const pass of [undefined, '', 'x', `${Date.now() + 1e9}.${'0'.repeat(64)}`, passFor(other), passFor(mine, Date.now() - 8 * 86_400_000)]) expect((await ask(mine, pass)).status).toBe(403)
  expect([cloned, spent]).toEqual([0, 0])
  expect(await (await call('enrol', { sample: mine })).json()).toEqual({ reason: 'words' })
  said = CONSENT
  const { pass } = await (await call('enrol', { sample: mine })).json() as { pass: string }
  expect((await ask(mine, pass)).status).toBe(200)
  expect((await ask(other, pass)).status).toBe(403)
  expect((await ask(mine, pass, 'tl')).status).toBe(400)
})
it('needs most of the permission sentence, in order', () => {
  expect(agreed(CONSENT)).toBe(true)
  expect(agreed('I\'m the owner of this voice and I agree that eves may make an A.I. copy of it for my own translation')).toBe(true)
  for (const x of ['', 'I agree', 'I do not know this voice', CONSENT.replace('I am', 'He is'), CONSENT.replace('I agree', 'I refused to agree'), CONSENT + ' I take that back.', CONSENT + ' I withdraw.', CONSENT + ' I lied.', CONSENT.replace(/\.$/, ' for scams.'), CONSENT.replace('I am the', 'I am not the'), CONSENT.replace('I agree', 'I do not agree'), CONSENT.replace('I agree', 'I don’t agree'), CONSENT + ' And here is somebody else talking about the weather in the city today.', 'Here is somebody else talking about the weather in the city. ' + CONSENT, CONSENT.split(' ').reverse().join(' ')]) expect(agreed(x)).toBe(false)
})
it('has only real phrase ids and complete signs in the offline guide', () => {
  const ids = new Set(PHRASES.map(p => p.id))
  expect([...SITUATIONS.flatMap(s => [...s.say, ...s.hear]), ...Object.values(EXTRA).flatMap(x => Object.keys(x))].filter(id => !ids.has(id))).toEqual([])
  expect(Object.values(SIGNS).flatMap(s => Object.values(s)).every(Boolean)).toBe(true)
  expect(SITUATIONS).toHaveLength(10); expect(EMERGENCY.length).toBeGreaterThan(15)
})
it('says so when Sarvam has no voice for a language', async () => {
  vi.stubEnv('SARVAM_KEY', 's')
  const body = JSON.stringify({ input: 'Hi', to: 'ja' }), out = await handle(new Request('https://eaves.test/api/gateway?path=text-to-speech', { method: 'POST', headers: { 'x-eaves': '1', 'content-length': String(body.length) }, body }), async () => 'ok')
  expect(await out.json()).toEqual({ reason: 'voice' })
})
it('lists the park people mean before a hotel named after it', () => {
  const row = (name: string, category: string, importance: number) => ({ lat: '0', lon: '0', name, display_name: name + ', Manila', category, importance })
  const rows = [row('Rizal Park Hotel', 'tourism', .233), row('Flag Pole', 'man_made', .229), row('Rizal Park', 'leisure', .08006), row('Parque Rizal', 'leisure', .08008), row('Dancing Fountain', 'amenity', .107)]
  expect(rank('Parque Rizal, Manila', rows)[0]!.category).toBe('leisure')
  expect(rank('Rizal Park, Manila', rows).map(r => r.name).slice(0, 2)).toEqual(['Parque Rizal', 'Rizal Park'])
})
it('asks again after an empty answer, counts the retry, and keeps the words when every try fails', async () => {
  vi.stubEnv('SARVAM_KEY', 's')
  const blank = { language: '', confidence: 0, transcript: '', roman: '', english: '' }, good = { language: 'tl', confidence: .9, transcript: 'Kumain ka na ba?', roman: '', english: 'Have you eaten?' }
  let answers: object[] = [], units = 0, chats = 0, status = 200
  vi.stubGlobal('fetch', async (url: string) => { if (!url.includes('chat')) return Response.json({ transcript: 'କୁମାଇନ କା ନା ବା', language_code: 'od-IN', language_probability: .95 }); chats++; return Response.json({ choices: [{ message: { content: JSON.stringify(answers.shift() ?? blank) } }] }, { status }) })
  const run = async (list: object[]) => { answers = list; units = chats = 0; const out = await (await hear(2, async (_, n) => { units += n ?? 1; return 'ok' })).json() as { sarvam: object; second: { transcript: string } | null }; return [out.second?.transcript, chats, units, !!out.sarvam] }
  expect(await run([blank, good])).toEqual([good.transcript, 2, 3, true])
  expect(await run([])).toEqual([undefined, 3, 4, true])
  status = 402
  expect(await run([])).toEqual([undefined, 1, 2, true])
})
it('answers a scan honestly when the photo has no words and no second look is left', async () => {
  vi.stubEnv('SARVAM_KEY', 's')
  const look = (units: number) => { let left = units; const body = JSON.stringify({ input: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==', to: 'en' }); return handle(new Request('https://eaves.test/api/gateway?path=see', { method: 'POST', headers: { 'content-type': 'application/json', 'x-eaves': '1', 'content-length': String(body.length) }, body }), async () => (left-- > 0 ? 'ok' : 'day')) }
  let reply: object = { about: 'A beach', place: null, regions: [] }, asked = 0
  vi.stubGlobal('fetch', async () => { asked++; return Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }] }) })
  const none = await look(1)
  expect([none.status, asked]).toEqual([200, 1])
  expect(await none.json()).toMatchObject({ about: 'A beach', regions: [] })
  reply = { about: 'A sign', place: { city: 'Pushkar', region: 'Rajasthan', country: 'IN', clue: '<b>Pushkar</b>' }, regions: [{ box_2d: [100, 200, 300, 400], text: 'पुष्कर', code: 'hi', confidence: .98, clear: true, translation: 'Pushkar' }] }
  expect(await (await look(1)).json()).toMatchObject({ place: { city: 'Pushkar', country: 'IN', clue: 'bPushkarb' }, regions: [{ box: [.2, .1, .4, .3], text: 'पुष्कर' }] })
})
