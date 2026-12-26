/** Friends and their messages. Nothing is asked until the person has joined. */
import { WHY_UNKIND, type Unkind } from '../../worker/kind'
import type { RoomsView, TalkAction, TalkView } from '../../worker/talk'
import { demoAccount } from '../platform/account'
import { isDemo } from '../platform/demo'
import { demoSearch, demoTalk, demoVoice } from './demoServer'
import { API } from './sarvam'

export type { RoomsView, TalkView } from '../../worker/talk'
const WHY: Record<string, string> = {
  age: 'Messages are for people aged 13 and over.', handle: 'Choose a public handle first.', join: 'Join first.', nobody: 'Nobody has that handle.', yourself: 'That is your own handle.', away: 'This person is not taking friend requests.',
  already: 'You are already friends.', asked: 'You already asked. They can answer when they open Friends.', 'ask-limit': 'That is enough requests for today.', blocked: 'You blocked this person. Unblock them first.', 'not-friends': 'You can only write to friends.',
  muted: 'Your messages are paused for a while because of the words used or reports from others.', gone: 'That is no longer there.', empty: 'Write something first.', enough: 'That is enough for today. It starts again tomorrow.', minute: 'Slow down a little and try again in a minute.', day: 'Everyone’s messages for today are used up. They start again tomorrow.', full: 'That list is full.', late: 'A message can be edited for three minutes after it is sent.', voice: 'That recording could not be sent. Keep it under 30 seconds.', size: 'That recording is too long to send.', type: 'That could not be done.',
}
async function send<V extends { joined: boolean }>(of: 'friends' | 'rooms', secret: string | undefined, action?: TalkAction): Promise<V> {
  if (isDemo && action) throw new Error('Sending is switched off in this preview.')
  if (isDemo || demoAccount()) { const out = await demoTalk(of, action); if (out.reason) throw new Error(WHY[out.reason] ?? WHY_UNKIND[out.reason as Unkind] ?? 'That could not be done.'); return out.view as unknown as V }
  let res: Response
  try {
    res = await fetch(API + '/social?with=' + of, { method: action ? 'POST' : 'GET', headers: { ...(secret ? { 'x-eaves-account': secret } : {}), ...(action ? { 'x-eaves': '1', 'content-type': 'application/json' } : {}) }, body: action ? JSON.stringify(action) : undefined })
  } catch { throw new Error('Could not reach your messages. Check your connection.') }
  const json = await res.json().catch(() => null) as (V & { reason?: string }) | null
  if (!res.ok || !json || !('joined' in json)) throw new Error(WHY[json?.reason ?? ''] ?? WHY_UNKIND[json?.reason as Unkind] ?? 'Messages are not available right now.')
  return json
}
export const talk = (secret: string, action?: TalkAction) => send<TalkView>('friends', secret, action)
/** The public rooms can be read before joining. */
export const rooms = (secret?: string, action?: TalkAction) => send<RoomsView>('rooms', secret, action)

export interface Handle { handle: string; face: string }
/** Handles to offer as someone types. A failed look is just an empty list. */
export async function findHandles(secret: string, q: string): Promise<Handle[]> {
  if (isDemo || demoAccount()) return demoSearch(q)
  try {
    const res = await fetch(`${API}/social?with=friends&q=${encodeURIComponent(q)}`, { headers: { 'x-eaves-account': secret } })
    return res.ok ? ((await res.json()) as { handles: Handle[] }).handles : []
  } catch { return [] }
}
/** The sound of a voice message, as a data address the player can read. */
export async function voiceOf(secret: string | undefined, at: { room?: string; who?: string; id: string }): Promise<string> {
  if (isDemo || demoAccount()) return demoVoice(at)
  const res = await fetch(`${API}/social?${new URLSearchParams({ with: 'voice', ...at })}`, { headers: secret ? { 'x-eaves-account': secret } : {} }).catch(() => null)
  const json = await res?.json().catch(() => null) as { data?: string } | null
  if (!json?.data) throw new Error('That voice message is no longer there.')
  return json.data
}
