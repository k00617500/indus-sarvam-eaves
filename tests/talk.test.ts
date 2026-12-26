import { expect, it } from 'vitest'
import { unkind } from '../worker/kind'
import { apply, EMPTY_FEED, view, type Action, type Feed } from '../worker/social'
import { applyTalk, EMPTY_TALK, renameTalk, viewRooms, viewTalk, type Talk, type TalkAction } from '../worker/talk'

const names: Record<string, string> = { ana: 'A', ben: 'B', cat: 'C', dan: 'D', eve: 'E' }
let clock = 1e12
const tag = (a: string, b: string) => a + '>' + b
const raw = (t: Talk, who: string, a: TalkAction, now = clock += 61_000) => applyTalk(t, a.type === 'ask' ? a : { ...a, who: tag(names[who]!, names[(a.to ?? '').replace('@', '')] ?? '') }, names[who]!, { handle: who, face: 'myna', find: h => names[h], tag }, now)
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
  expect(viewTalk(t, 'B', clock, tag).friends[0]).toMatchObject({ handle: 'ana', lines: [{ mine: false, text: 'नमस्ते!' }] })
  expect(viewTalk(t, 'C', clock, tag).friends).toEqual([])
  expect(JSON.stringify(viewTalk(t, 'B', clock, tag))).not.toContain('owner')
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
  expect(viewTalk(t, 'A', clock, tag).friends).toEqual([])
  expect(raw({ ...t, writes: [] }, 'ana', { type: 'ask', to: 'ben' })).toBe('away')
})
it('mutes a person three others reported, and keeps strangers from reporting', () => {
  let t = joined()
  expect(raw(t, 'ben', { type: 'report', to: 'ana' })).toBe('gone')
  for (const n of ['ben', 'cat', 'dan']) { t = run(run(t, 'ana', { type: 'ask', to: n }), n, { type: 'report', to: 'ana' }) }
  expect(raw(t, 'ana', { type: 'ask', to: 'eve' })).toBe('muted')
  expect(viewTalk(run(t, 'ana', { type: 'leave' }), 'A', clock, tag).joined).toBe(false)
  expect(raw(run(run(t, 'ana', { type: 'leave' }), 'ana', { type: 'join', adult: true }), 'ana', { type: 'ask', to: 'eve' })).toBe('muted')
})
it('drops messages after thirty days', () => {
  const t = run(friends(), 'ana', { type: 'say', to: 'ben', text: 'hi' })
  expect(viewTalk(t, 'B', clock + 31 * 86_400_000, tag).friends[0]!.lines).toEqual([])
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
  t = run(run(run(friends(), 'ben', { type: 'block', to: 'ana' }), 'ana', { type: 'leave' }), 'ana', { type: 'join', adult: true })
  expect(raw(t, 'ana', { type: 'ask', to: 'ben' })).toBe('away')
})
it('can still report someone after removing them', () => {
  const t = run(run(friends(), 'ana', { type: 'say', to: 'ben', text: 'hi' }), 'ana', { type: 'unfriend', to: 'ben' })
  expect(run(t, 'ben', { type: 'report', to: 'ana' }).complaints).toHaveLength(1)
})

it('never lets a changed handle receive a message', () => {
  // Ana gives up her handle, Eve takes it, and Ben writes in the chat he had with Ana.
  let t = renameTalk(friends(), 'A', 'ana_new', '')
  const chat = viewTalk(t, 'B', clock, tag).friends[0]!
  expect(chat.handle).toBe('ana_new')
  t = applyTalk(t, { type: 'say', who: chat.id, text: 'hi' }, 'B', { handle: 'ben', face: '', find: h => ({ ana: 'E' })[h], tag }, clock += 61_000) as Talk
  expect(viewTalk(t, 'A', clock, tag).friends[0]!.lines).toHaveLength(1)
  expect(viewTalk(t, 'E', clock, tag).friends).toEqual([])
  const feed = apply(apply(EMPTY_FEED, { type: 'hello', handle: 'ana' }, 'A', 'v', 1) as Feed, { type: 'hello', handle: 'ana_new' }, 'A', 'v', 2) as Feed
  expect(apply(feed, { type: 'hello', handle: 'ana' }, 'E', 'w', 3)).toBe('taken')
  expect(typeof apply(feed, { type: 'hello', handle: 'ana' }, 'A', 'v', 3)).toBe('object')
  expect(typeof apply(feed, { type: 'hello', handle: 'ana' }, 'E', 'w', 31 * 86_400_000)).toBe('object')
})
it('does not let getting away from people use up the day for everyone', () => {
  let t = joined()
  for (let i = 0; i < 90; i++) { const r = applyTalk(t, { type: i % 2 ? 'unsay' : 'decline', who: 'x' }, 'Z' + i, { handle: 'z', face: '', from: 'one address', find: () => undefined, tag }, clock); if (typeof r === 'object' && !('reason' in r)) t = r }
  expect(typeof raw(run(run(t, 'ana', { type: 'ask', to: 'ben' }), 'ben', { type: 'accept', to: 'ana' }), 'ana', { type: 'say', to: 'ben', text: 'hi' })).toBe('object')
})
it('keeps a deleted message for a report, out of sight, and a block takes the chat away', () => {
  let t = run(friends(), 'ana', { type: 'say', to: 'ben', text: 'something bad' })
  t = run(t, 'ana', { type: 'unsay', to: 'ben', id: viewTalk(t, 'A', clock, tag).friends[0]!.lines[0]!.id })
  expect(JSON.stringify(viewTalk(t, 'B', clock, tag))).not.toContain('something bad')
  expect(run(t, 'ben', { type: 'report', to: 'ana' }).complaints[0]!.lines[0]!.text).toBe('something bad')
  expect(run(run(friends(), 'ana', { type: 'say', to: 'ben', text: 'hi' }), 'ben', { type: 'block', to: 'ana' }).chats).toEqual({})
})
it('keeps a blocked person away in Community too, and lets replies be reported and removed', () => {
  const hi = (f: Feed, who: string, a: Action, n: number) => apply(f, { handle: who.toLowerCase() + who.toLowerCase(), ...a }, who, 'v' + who, n, (by, x) => by === 'A' && x === 'B')
  const f = hi(EMPTY_FEED, 'A', { type: 'post', text: 'hello' }, 1) as Feed, id = f.posts[0]!.id
  expect(hi(f, 'B', { type: 'reply', id, text: 'hi' }, 2)).toBe('gone')
  expect(hi(f, 'B', { type: 'challenge', to: 'aa', lang: 'hi-IN', ids: [], score: 1 }, 2)).toBe('nobody')
  const g = hi(f, 'C', { type: 'reply', id, text: 'nice' }, 3) as Feed, reply = g.posts[0]!.replies[0]!.id
  expect(hi(g, 'D', { type: 'unreply', id, reply }, 4)).toBe('not-yours')
  expect((hi(g, 'A', { type: 'unreply', id, reply }, 4) as Feed).posts[0]!.replies).toEqual([])
  expect(view(['D', 'E', 'F'].reduce((x, w, i) => hi(x, w, { type: 'report', id, reply }, 5 + i) as Feed, g), 'Z').posts[0]!.replies).toEqual([])
  expect(hi(EMPTY_FEED, 'A', { type: 'post', text: 'ok', language: 'you bitch' }, 1)).toBe('harsh')
})

it('lets a person be reported after they removed, blocked or left first', () => {
  const said = run(friends(), 'ana', { type: 'say', to: 'ben', text: 'something bad' })
  for (const a of [{ type: 'unfriend', to: 'ben' }, { type: 'block', to: 'ben' }, { type: 'leave' }]) {
    const t = run(said, 'ana', a), past = viewTalk(t, 'B', clock, tag).past
    expect(past).toHaveLength(1)
    const done = run(t, 'ben', { type: 'report', to: 'ana' })
    expect(done.complaints[0]!.lines[0]!.text).toBe('something bad')
    expect(viewTalk(done, 'B', clock, tag).past).toEqual([])
  }
})
it('keeps a blocked person out of sight and out of challenges after a new handle', () => {
  const f = apply(EMPTY_FEED, { type: 'post', handle: 'new_name', text: 'hello' }, 'B', 'v', 1) as Feed
  expect(view(f, 'A', 2, ['B']).posts).toEqual([])
  expect(view(f, 'A', 2).posts).toHaveLength(1)
})
it('counts the week for a report from the removal, and keeps the bad line', () => {
  let t = run(friends(), 'ana', { type: 'say', to: 'ben', text: 'something bad' })
  for (let i = 0; i < 12; i++) t = run(t, 'ben', { type: 'say', to: 'ana', text: 'stop ' + i })
  clock += 8 * 86_400_000
  t = run(t, 'ana', { type: 'leave' })
  t = run(t, 'ben', { type: 'report', to: 'ana' })
  expect(JSON.stringify(t.complaints[0]!.lines)).toContain('something bad')
  expect(raw(t, 'ben', { type: 'report', to: 'ana' })).toBe(t)
  expect(viewTalk(run(friends(), 'ana', { type: 'say', to: 'ben', text: 'x' }), 'B', clock + 8 * 86_400_000, tag).past).toEqual([])
})
it('keeps a pause on someone who left before the third report', () => {
  let t = joined()
  for (const n of ['ben', 'cat', 'dan']) t = run(run(run(t, 'ana', { type: 'ask', to: n }), n, { type: 'accept', to: 'ana' }), 'ana', { type: 'say', to: n, text: 'bad' })
  t = run(run(t, 'ben', { type: 'report', to: 'ana' }), 'cat', { type: 'report', to: 'ana' })
  t = run(run(run(t, 'ana', { type: 'leave' }), 'dan', { type: 'report', to: 'ana' }), 'ana', { type: 'join', adult: true })
  expect(raw(t, 'ana', { type: 'ask', to: 'eve' })).toBe('muted')
})
it('has public rooms that anyone can read and only members can write in', () => {
  expect(raw(EMPTY_TALK, 'ana', { type: 'post', room: 'lobby', text: 'hi' })).toBe('join')
  let t = run(joined(), 'ana', { type: 'post', room: 'lobby', text: 'Namaste, everyone' })
  const seen = viewRooms(t, '', clock, tag)
  expect(seen.joined).toBe(false)
  expect(seen.rooms[0]!.lines[0]).toMatchObject({ handle: 'ana', mine: false, text: 'Namaste, everyone' })
  expect(JSON.stringify(seen)).not.toContain('owner')
  const id = seen.rooms[0]!.lines[0]!.id
  expect(raw(t, 'ben', { type: 'unpost', room: 'lobby', id })).toBe('gone')
  expect(raw(t, 'ana', { type: 'flag', room: 'lobby', id })).toBe('gone')
  t = run(t, 'ben', { type: 'flag', room: 'lobby', id })
  expect(viewRooms(t, 'B', clock, tag).rooms[0]!.lines).toEqual([])
  expect(viewRooms(t, 'C', clock, tag).rooms[0]!.lines.length).toBe(1)
  t = run(run(t, 'cat', { type: 'flag', room: 'lobby', id }), 'dan', { type: 'flag', room: 'lobby', id })
  expect(viewRooms(t, 'E', clock, tag).rooms[0]!.lines).toEqual([])
  expect(raw(t, 'ana', { type: 'post', room: 'lobby', text: 'again' })).toBe('muted')
})
it('stops unkind words in rooms, and lets a person block a writer they met there', () => {
  let t = joined()
  const r = raw(t, 'ana', { type: 'post', room: 'help', text: 'you bitch' })
  expect(typeof r === 'object' && 'reason' in r && r.reason).toBe('harsh')
  t = run(t, 'ana', { type: 'post', room: 'help', text: 'hello' })
  t = run(t, 'ben', { type: 'block', to: 'ana' })
  expect(viewRooms(t, 'B', clock, tag).rooms[1]!.lines).toEqual([])
  t = run(t, 'ana', { type: 'leave' })
  expect(viewRooms(t, 'C', clock, tag).rooms[1]!.lines).toEqual([])
})
