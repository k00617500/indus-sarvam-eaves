import { expect, it } from 'vitest'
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
