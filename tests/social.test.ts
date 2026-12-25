import { expect, it } from 'vitest'
import { alternatives } from '../src/core/fixes'
import { apply, EMPTY_FEED, view, type Feed } from '../worker/social'

const run = (f: Feed, a: Parameters<typeof apply>[1], owner = 'me', visitor = 'v1', now = 1_000_000) => apply(f, a, owner, visitor, now) as Feed
it('keeps a handle for its owner and hides owner ids', () => {
  const f = run(EMPTY_FEED, { type: 'post', handle: 'mk', text: 'Hi #hindi' })
  expect(apply(f, { type: 'post', handle: 'MK', text: 'x' }, 'other', 'v2', 1_000_001)).toBe('taken')
  expect(JSON.stringify(view(f, 'other'))).not.toContain('"owner"')
  expect(view(f, 'me').posts[0]).toMatchObject({ by: 'mk', mine: true, likes: 0 })
})
it('likes toggle, only the owner deletes, three reports hide', () => {
  let f = run(EMPTY_FEED, { type: 'post', handle: 'mk', text: 'Hi' })
  const id = f.posts[0]!.id
  f = run(f, { type: 'like', handle: 'ann', id }, 'ann')
  expect(view(f, 'ann').posts[0]).toMatchObject({ likes: 1, liked: true })
  expect(apply(f, { type: 'delete', handle: 'ann', id }, 'ann', 'v1', 1_000_000)).toBe('not-yours')
  for (const v of ['a', 'b', 'c']) f = run(f, { type: 'report', handle: 'u_' + v, id }, v, v)
  expect(view(f, 'me').posts).toHaveLength(0)
})
it('ranks the board, rejects junk, rate limits and removes a person', () => {
  let f = run(EMPTY_FEED, { type: 'score', handle: 'mk', solid: 2, answers: 9, streak: 1 })
  f = run(f, { type: 'score', handle: 'ann', solid: 5, answers: 9, streak: 1 }, 'ann')
  expect(view(f, 'me').board.map(s => s.by)).toEqual(['ann', 'mk'])
  expect(apply(f, { type: 'score', handle: 'mk', solid: -1, answers: 0, streak: 0 }, 'me', 'v1', 1_000_000)).toBe('score')
  for (let i = 0; i < 20; i++) { const n = apply(f, { type: 'score', handle: 'mk', solid: 1, answers: 1, streak: 1 }, 'me', 'z', 1_000_000); if (typeof n !== 'string') f = n }
  expect(apply(f, { type: 'post', handle: 'mk', text: 'x' }, 'me', 'z', 1_000_000)).toBe('minute')
  f = run(f, { type: 'leave', handle: 'mk' }, 'me', 'q')
  expect([f.board.map(s => s.by), Object.keys(f.names)]).toEqual([['ann'], ['ann']])
})
it('suggests past corrections first, then likely languages', () => {
  expect(alternatives({ 'hi-IN': { 'ur-IN': 2 } }, 'hi-IN', ['hi-IN', 'ta-IN', 'ur-IN', 'en', 'bn-IN'])).toEqual(['ur-IN', 'ta-IN', 'en'])
})
it('carries a rename over, ignores an empty removal and caps posts per address', () => {
  let f = run(EMPTY_FEED, { type: 'post', handle: 'mk', text: 'Hi' })
  f = run(f, { type: 'post', handle: 'mk2', text: 'Again' })
  expect(f.posts.map(p => p.by)).toEqual(['mk2', 'mk2'])
  expect(apply(f, { type: 'leave', handle: 'x' }, 'nobody', 'v2', 1_000_000)).toBe(f)
  for (let i = 0; i < 8; i++) f = run(f, { type: 'post', handle: 'mk2', text: 'n' + i })
  expect(apply(f, { type: 'post', handle: 'ann', text: 'one more' }, 'ann', 'v1', 1_000_000)).toBe('post-limit')
  for (const handle of ['admin_team', 'the_admin', 'eaves_official']) expect(apply(f, { type: 'post', handle, text: 'x' }, 'b', 'v3', 1_000_000)).toBe('taken')
})

it('lets a second device answer a public challenge and replace its own score',()=>{
  const round=run(EMPTY_FEED,{type:'challenge',handle:'ana',language:'hi-IN',text:'Five phrases'})
  const {id,challenge}=view(round,'other').posts[0]!
  expect(challenge).toBe(true)
  const answer={type:'result',handle:'sam',id,answers:4}
  const first=run(round,answer,'other','v2')
  expect(first.posts[0]?.replies[0]?.text).toContain('4/5')
  expect(apply(first,{...answer,answers:6},'other','v2',1_000_001)).toBe('score')
  const retry=run(first,{...answer,answers:5},'other','v2',1_000_002)
  expect(retry.posts[0]?.replies).toHaveLength(1)
  expect(retry.posts[0]?.replies[0]?.text).toContain('5/5')
  expect(run(retry,{type:'leave'},'other','v2').posts[0]?.replies).toHaveLength(0)
})
