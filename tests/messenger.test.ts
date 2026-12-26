import { expect, it } from 'vitest'
import { applyTalk, clipOf, clipsIn, EDIT_MS, EMPTY_TALK, searchHandles, viewRooms, viewTalk, type Talk, type TalkAction } from '../worker/talk'

const names: Record<string, string> = { ana: 'A', ben: 'B', anabel: 'C', dan: 'D' }
const tag = (a: string, b: string) => a + '>' + b
let clock = 1e12
const raw = (t: Talk, who: string, a: TalkAction, now = (clock += 61_000)) => applyTalk(t, a.to && a.type !== 'ask' ? { ...a, who: tag(names[who]!, names[a.to]!) } : a, names[who]!, { handle: who, face: 'myna', find: h => names[h], tag }, now)
const run = (t: Talk, who: string, a: TalkAction, now?: number) => { const r = raw(t, who, a, now); if (typeof r === 'string' || 'reason' in r) throw new Error(typeof r === 'string' ? r : r.reason); return r }
const joined = () => Object.keys(names).reduce((t, n) => run(t, n, { type: 'join', adult: true }), EMPTY_TALK)
const friends = () => run(run(joined(), 'ana', { type: 'ask', to: 'ben' }), 'ben', { type: 'accept', to: 'ana' })
const lines = (t: Talk, who: string, now = clock) => viewTalk(t, names[who]!, now, tag).friends[0]!.lines
const said = () => run(friends(), 'ana', { type: 'say', to: 'ben', text: 'helo' })

it('edits your own words for three minutes and shows the old ones for three minutes', () => {
  let t = said()
  const id = lines(t, 'ana')[0]!.id, sent = clock
  expect(raw(t, 'ben', { type: 'edit', to: 'ana', id, text: 'x' })).toBe('gone')
  t = run(t, 'ana', { type: 'edit', to: 'ben', id, text: 'hello' }, sent + 1000)
  expect(lines(t, 'ben', sent + 2000)[0]).toMatchObject({ text: 'hello', edited: true, was: 'helo' })
  expect(lines(t, 'ben', sent + 1000 + EDIT_MS)[0]).toMatchObject({ edited: true, was: '' })
  expect(raw(t, 'ana', { type: 'edit', to: 'ben', id, text: 'late' }, sent + EDIT_MS + 1)).toBe('late')
  const bad = raw(t, 'ana', { type: 'edit', to: 'ben', id, text: 'you bitch' }, sent + 2000)
  expect(typeof bad === 'object' && 'reason' in bad).toBe(true)
})

it('keeps one reaction a person, and takes it back on a second tap', () => {
  let t = said()
  const id = lines(t, 'ana')[0]!.id
  t = run(t, 'ben', { type: 'react', to: 'ana', id, emoji: '❤️' })
  t = run(t, 'ben', { type: 'react', to: 'ana', id, emoji: '👍' })
  expect(lines(t, 'ben')[0]).toMatchObject({ reactions: [{ emoji: '👍', n: 1 }], reacted: '👍' })
  t = run(t, 'ben', { type: 'react', to: 'ana', id, emoji: '👍' })
  expect(lines(t, 'ana')[0]!.reactions).toEqual([])
})

it('deletes for you only, or for everyone', () => {
  let t = said()
  const id = lines(t, 'ana')[0]!.id
  t = run(t, 'ben', { type: 'hide', to: 'ana', id })
  expect(lines(t, 'ben')).toEqual([])
  expect(lines(t, 'ana')).toHaveLength(1)
  t = run(t, 'ana', { type: 'unsay', to: 'ben', id })
  expect(lines(t, 'ana')).toEqual([])
})

it('lets only those who can see a voice message fetch it', () => {
  let t = run(friends(), 'ana', { type: 'say', to: 'ben', voice: 4, clip: 'k1' })
  const id = lines(t, 'ben')[0]!.id
  expect(lines(t, 'ben')[0]).toMatchObject({ voice: 4, text: '' })
  expect(clipOf(t, 'B', { who: tag('B', 'A'), id }, clock, tag)).toBe('k1')
  expect(clipOf(t, 'D', { who: tag('D', 'A'), id }, clock, tag)).toBe('')
  t = run(t, 'ben', { type: 'hide', to: 'ana', id })
  expect(clipOf(t, 'B', { who: tag('B', 'A'), id }, clock, tag)).toBe('')
  expect(raw(t, 'ana', { type: 'say', to: 'ben', voice: 99, clip: 'k2' })).toBe('voice')
  expect([...clipsIn(t)]).toEqual(['k1'])
  t = run(t, 'ana', { type: 'post', room: 'lobby', voice: 2, clip: 'k3' })
  expect(clipOf(t, '', { room: 'lobby', id: viewRooms(t, '', clock, tag).rooms[0]!.lines[0]!.id }, clock, tag)).toBe('k3')
})

it('offers the most recent people first, then the closest handle', () => {
  let t = joined()
  t = run(t, 'dan', { type: 'post', room: 'lobby', text: 'hi' })
  expect(searchHandles(t, 'B', '')[0]!.handle).toBe('dan')
  expect(searchHandles(t, 'B', '@ana').map(h => h.handle)).toEqual(['ana', 'anabel'])
  expect(searchHandles(t, 'B', 'anabl')[0]!.handle).toBe('anabel')
  expect(searchHandles(t, 'B', 'zzzz')).toEqual([])
  expect(searchHandles(t, 'nobody', 'ana')).toEqual([])
  t = run(t, 'ana', { type: 'ask', to: 'ben' })
  t = run(t, 'ben', { type: 'block', to: 'ana' })
  expect(searchHandles(t, 'B', 'ana').map(h => h.handle)).toEqual(['anabel'])
})
