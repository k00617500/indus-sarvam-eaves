import { expect, it } from 'vitest'
import { unkind } from '../worker/kind'
import { apply, EMPTY_FEED } from '../worker/social'
import { applyTalk, EMPTY_TALK, viewTalk, type Talk, type TalkAction } from '../worker/talk'

const names: Record<string, string> = { ana: 'A', ben: 'B', cat: 'C', dan: 'D', eve: 'E' }
let clock = 1e12
const raw = (t: Talk, who: string, a: TalkAction, now = clock += 61_000) => applyTalk(t, a, names[who]!, { handle: who, face: 'myna', find: h => names[h] }, now)
const run = (t: Talk, who: string, a: TalkAction) => { const r = raw(t, who, a); if (typeof r === 'string' || 'reason' in r) throw new Error(typeof r === 'string' ? r : r.reason); return r }
const joined = () => Object.keys(names).reduce((t, n) => run(t, n, { type: 'join', adult: true }), EMPTY_TALK)
const friends = () => run(run(joined(), 'ana', { type: 'ask', to: '@Ben' }), 'ben', { type: 'accept', to: 'ana' })

it('stops sexual, harsh and threatening words, however they are spelt', () => {
  for (const [s, why] of [['send nudes', 'sexual'], ['what the FUUUCK', 'harsh'], ['f u c k off', 'harsh'], ['f*ck you', 'harsh'], ['sh1t', 'harsh'], ['putangina mo', 'harsh'], ['ang bobo mo', 'harsh'], ['you are so ugly', 'harsh'], ['I will kill you', 'threat'], ['papatayin kita', 'threat'], ['तू चूतिया है', 'harsh'], ['мудак сука', 'sexual'], ['call 0917 555 1234', 'contact'], ['see bad-site.com', 'contact'], ['me@mail.com', 'contact']] as const) expect([s, unkind(s)]).toEqual([s, why])
})
it('leaves ordinary sentences alone', () => {
  for (const s of ['Good morning! How do you say class in Hindi?', 'I passed my assessment as planned', 'Kumain ka na ba?', 'Masarap ang puto at kutsinta', 'नमस्ते, आप कैसे हैं?', 'It is 10:30, see you at 4', 'My score is 120 of 150', 'Scunthorpe is a town', 'こんにちは', 'The Dickens novel', 'kill the lights please', 'Magandang umaga po sa inyong lahat', 'Analysis of the cocktail menu', '¿Dónde está el baño?']) expect([s, unkind(s)]).toEqual([s, ''])
})
it('lets only friends write to each other', () => {
  expect(raw(joined(), 'ana', { type: 'say', to: 'ben', text: 'hi' })).toBe('not-friends')
  const t = run(friends(), 'ana', { type: 'say', to: 'ben', text: 'नमस्ते!' })
  expect(viewTalk(t, 'B', clock).friends[0]).toMatchObject({ handle: 'ana', lines: [{ mine: false, text: 'नमस्ते!' }] })
  expect(viewTalk(t, 'C', clock).friends).toEqual([])
  expect(JSON.stringify(viewTalk(t, 'B', clock))).not.toContain('owner')
})
it('needs the age tick before anything', () => {
  expect(raw(EMPTY_TALK, 'ana', { type: 'join' })).toBe('age')
  expect(raw(EMPTY_TALK, 'ana', { type: 'ask', to: 'ben' })).toBe('join')
})
it('pauses a person after three refused messages, and never keeps the words', () => {
  let t = friends()
  for (let i = 0; i < 3; i++) { const r = raw(t, 'ana', { type: 'say', to: 'ben', text: 'you bitch' }); if (typeof r === 'string' || !('reason' in r)) throw new Error('kept'); expect(r.reason).toBe('harsh'); t = r.talk }
  expect(raw(t, 'ana', { type: 'say', to: 'ben', text: 'sorry' })).toBe('muted')
  expect(JSON.stringify(t)).not.toContain('bitch')
})
it('blocks without telling, and a block works when the daily limit is reached', () => {
  const full = { ...friends(), writes: Array.from({ length: 150 }, () => [clock, 'Z'] as [number, string]) }
  expect(raw(full, 'ana', { type: 'say', to: 'ben', text: 'hi' })).toBe('day')
  const t = run(full, 'ben', { type: 'block', to: 'ana' })
  expect(viewTalk(t, 'A', clock).friends).toEqual([])
  expect(raw({ ...t, writes: [] }, 'ana', { type: 'ask', to: 'ben' })).toBe('away')
})
it('mutes a person three others reported, and keeps strangers from reporting', () => {
  let t = joined()
  expect(raw(t, 'ben', { type: 'report', to: 'ana' })).toBe('gone')
  for (const n of ['ben', 'cat', 'dan']) { t = run(run(t, 'ana', { type: 'ask', to: n }), n, { type: 'report', to: 'ana' }) }
  expect(raw(t, 'ana', { type: 'ask', to: 'eve' })).toBe('muted')
  expect(viewTalk(run(t, 'ana', { type: 'leave' }), 'A', clock).joined).toBe(false)
  expect(raw(run(run(t, 'ana', { type: 'leave' }), 'ana', { type: 'join', adult: true }), 'ana', { type: 'ask', to: 'eve' })).toBe('muted')
})
it('drops messages after thirty days', () => {
  const t = run(friends(), 'ana', { type: 'say', to: 'ben', text: 'hi' })
  expect(viewTalk(t, 'B', clock + 31 * 86_400_000).friends[0]!.lines).toEqual([])
})
it('checks posts and handles too', () => {
  expect(apply(EMPTY_FEED, { type: 'post', handle: 'mk', text: 'you are an idiot' }, 'me', 'v', 1)).toBe('harsh')
  expect(apply(EMPTY_FEED, { type: 'hello', handle: 'sexy_girl' }, 'me', 'v', 1)).toBe('unkind')
})
it('sees through swapped letters and hidden addresses, and leaves dates alone', () => {
  for (const s of ['fuuck', 'f u u c k', 'fvck', 'fu\u0441k', 's h i t', 'send noods']) expect(unkind(s), s).not.toBe('')
  for (const s of ['bit.ly/abc', 't . me/x', 'ig: bob_99', 'my insta is bob']) expect(unkind(s), s).toBe('contact')
  for (const s of ['Where is the bus exit', 'this exact place', 'she has expired', 'I live in Sussex', 'jerk chicken', '2026-12-26', 'cocktail']) expect(unkind(s), s).toBe('')
})
it('does not ask again after a no, and leaving erases no block', () => {
  let t = run(run(joined(), 'ana', { type: 'ask', to: 'ben' }), 'ben', { type: 'decline', to: 'ana' })
  expect(raw(t, 'ana', { type: 'ask', to: 'ben' })).toBe('asked')
  t = run(run(run(joined(), 'ben', { type: 'block', to: 'ana' }), 'ana', { type: 'leave' }), 'ana', { type: 'join', adult: true })
  expect(raw(t, 'ana', { type: 'ask', to: 'ben' })).toBe('away')
})
it('can still report someone after removing them', () => {
  const t = run(run(friends(), 'ana', { type: 'say', to: 'ben', text: 'hi' }), 'ana', { type: 'unfriend', to: 'ben' })
  expect(run(t, 'ben', { type: 'report', to: 'ana' }).complaints).toHaveLength(1)
})
