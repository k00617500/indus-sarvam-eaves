/** The public feed and leaderboard. Nothing is sent until the person taps to share. */
import type { Action, FeedView } from '../../worker/social'
import { isDemo } from '../platform/demo'
import { API } from './sarvam'

export type { FeedView } from '../../worker/social'
const WHY: Record<string, string> = {
  unsafe: 'Keep it respectful. Leave out insults, sexual content, links and personal contact details.',
  friends: 'Both people must accept before messaging.', duplicate: 'This request or score was already received.', full: 'This list is full.',
  taken: 'That handle is taken. Choose another.', handle: 'Use 2 to 24 letters, numbers or underscores.', empty: 'Write something first.',
  minute: 'Too many in a minute. Wait a little.', day: 'The community limit for today is reached.', gone: 'That post is no longer there.', nobody: 'That handle is unavailable.', yourself: 'You cannot challenge yourself.', ended: 'This challenge has closed.', played: 'You already played this one.', 'duel-limit': 'Ten challenges a day is the limit.', 'not-yours': 'This challenge is for someone else.', 'post-limit': 'Ten posts a day is the limit.',
}

async function call(secret: string | undefined, action?: Action): Promise<FeedView> {
  if (isDemo) throw new Error('The community is switched off in this preview.')
  let res: Response
  try {
    res = await fetch(API + '/social', {
      method: action ? 'POST' : 'GET',
      headers: { ...(secret ? { 'x-eaves-account': secret } : {}), ...(action ? { 'x-eaves': '1', 'content-type': 'application/json' } : {}) },
      body: action ? JSON.stringify(action) : undefined,
    })
  } catch { throw new Error('Could not reach the community. Check your connection.') }
  const json = await res.json().catch(() => null) as (FeedView & { reason?: string }) | null
  if (!res.ok || !json?.posts) throw new Error(WHY[json?.reason ?? ''] ?? 'The community is not available right now.')
  return json
}
export const loadFeed = (secret?: string) => call(secret)
export const act = (secret: string, action: Action) => call(secret, action)
export const newSecret = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('')
