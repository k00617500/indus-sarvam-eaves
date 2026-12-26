import { execFileSync } from 'node:child_process'
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, it } from 'vitest'

// Vitest loads files its own way, so this runs the gateway in plain Node, as the server does.
it('hears a recording in plain Node', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'eaves-')), 'run.mjs'), at = (p: string) => JSON.stringify(pathToFileURL(resolve(p)).href)
  writeFileSync(file, `
process.env.SARVAM_KEY = 's'
const asked = []
globalThis.fetch = async url => { asked.push(url.includes('chat') ? 'chat' : 'speech'); return url.includes('chat') ? Response.json({ choices: [{ message: { content: JSON.stringify({ language: 'tl', confidence: .9, transcript: 'x', roman: '', english: 'y' }) } }] }) : Response.json({ transcript: globalThis.said, language_code: globalThis.code, language_probability: .97 }) }
const { handle } = await import(${at('worker/gateway.ts')})
const run = async (said, code) => { globalThis.said = said; globalThis.code = code; asked.length = 0; const f = new FormData(); f.set('file', new File([new Uint8Array(900)], 'a.webm', { type: 'audio/webm' })); f.set('language_code', 'unknown'); const r = new Request('https://e.test/api/gateway?path=hear', { method: 'POST', headers: { 'x-eaves': '1', 'content-length': '1200' }, body: f }); return [(await handle(r, async () => 'ok')).status, asked.join()] }
console.log(JSON.stringify([await run('mujhe station jaana hai', 'en-IN'), await run('where is the train station please', 'en-IN'), await run('मुझे स्टेशन जाना है', 'hi-IN'), await run('କୁମାଇନ କା ନା ବା କାନିନା', 'od-IN')]))`)
  const out = execFileSync(process.execPath, ['--import', pathToFileURL(resolve('scripts/ts-hooks.mjs')).href, file], { encoding: 'utf8', timeout: 15_000 })
  rmSync(dirname(file), { recursive: true })
  expect(JSON.parse(out.trim().split('\n').at(-1)!)).toEqual([[200, 'speech,chat'], [200, 'speech'], [200, 'speech,chat'], [200, 'speech,chat']])
}, 20_000)
