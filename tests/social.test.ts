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
it('keeps the score to beat hidden until the rival has played once', () => {
  const ids = ['greet0', 'greet1', 'way0', 'way1', 'ride0']
  let f = run(EMPTY_FEED, { type: 'post', handle: 'ann', text: 'Hi' }, 'ann', 'v2')
  expect(apply(f, { type: 'challenge', handle: 'mk', to: '@nobody', lang: 'hi-IN', ids, score: 4 }, 'me', 'v1', 1_000_000)).toBe('nobody')
  expect(apply(f, { type: 'challenge', handle: 'mk', lang: 'hi-IN', ids: ids.slice(1), score: 4 }, 'me', 'v1', 1_000_000)).toBe('score')
  f = run(f, { type: 'challenge', handle: 'mk', to: '@Ann', lang: 'hi-IN', ids, score: 4 })
  const id = f.duels![0]!.id
  expect(view(f, 'ann', 1_000_000).duels[0]).toMatchObject({ forMe: true, score: null, answers: [] })
  expect(view(f, 'bob', 1_000_000).duels).toHaveLength(0)
  expect(apply(f, { type: 'answer', handle: 'bob', id, score: 5 }, 'bob', 'v3', 1_000_000)).toBe('not-yours')
  f = run(f, { type: 'answer', handle: 'ann', id, score: 5 }, 'ann', 'v2')
  expect(view(f, 'ann', 1_000_000).duels[0]).toMatchObject({ played: true, score: 4 })
  expect(apply(f, { type: 'answer', handle: 'ann', id, score: 5 }, 'ann', 'v2', 1_000_000)).toBe('played')
  expect(run(f, { type: 'leave', handle: 'mk' }).duels).toHaveLength(0)
})
it('closes a challenge at its deadline and then shows the result', () => {
  const f = run(EMPTY_FEED, { type: 'challenge', handle: 'mk', lang: 'hi-IN', ids: ['greet0', 'greet1', 'way0', 'way1', 'ride0'], score: 4, days: 1 })
  const id = f.duels![0]!.id, later = 1_000_000 + 86_400_001
  expect(view(f, 'ann', 1_000_000).duels[0]).toMatchObject({ over: false, score: null })
  expect(apply(f, { type: 'answer', handle: 'ann', id, score: 5 }, 'ann', 'v2', later)).toBe('ended')
  expect(view(f, 'ann', later).duels[0]).toMatchObject({ over: true, score: 4 })
})
