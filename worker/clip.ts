import { LINES } from './episodeLines'
import { PACKS } from '../src/content/phrases'
import { isLang } from '../src/core/places'
import { canVoice } from '../src/core/support'
import { isVoice } from '../src/core/voices'
import { handle } from './gateway'

type Take = Parameters<typeof handle>[1]
/** The words of one built-in line: an audiobook turn (`e`, episode, turn) or a phrase from a pack (`p`, phrase id). */
function wordsOf(q: URLSearchParams) {
  const said = q.get('l') ?? '', lang = said === 'en-IN' ? 'en' : said
  if (!isLang(lang)) return
  if (q.get('k') === 'p') { const id = q.get('i') ?? ''; return Object.hasOwn(PACKS[lang] ?? {}, id) ? PACKS[lang]![id]!.native : undefined }
  const [i, n] = [q.get('i'), q.get('n')]
  if (q.get('k') !== 'e' || !/^(0|[1-9]\d?)$/.test(i ?? '') || !/^(0|[1-9]\d?)$/.test(n ?? '')) return
  return LINES[lang]?.[+i!]?.[+n!]
}
/**
 * Speech for words that ship with the app. They hold nothing personal, so the finished sound may stay in Vercel's cache:
 * the first listener waits for it and everyone after that gets it at once, without another provider call.
 * Only built-in lines can be asked for, never free text.
 */
export async function clip(request: Request, take: Take): Promise<Response> {
  const q = new URL(request.url).searchParams, voice = q.get('v') ?? '', none = (status: number) => Response.json({ reason: 'input' }, { status, headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' } })
  // Each sound has one address. Another order, a repeat or an extra name would store a second copy of it.
  const names = [...q.keys()].filter(k => k !== 'path').join(), all = q.get('k') === 'p' ? 'k,i,l' : 'k,i,n,l'
  if (/[%+]/.test(new URL(request.url).search) || q.getAll('path').some((p, i) => i > 0 || p !== 'clip') || names !== all + (voice ? ',v' : '') || (voice && !isVoice(voice))) return none(400)
  const words = wordsOf(q)
  if (!words) return none(404)
  const body = JSON.stringify({ input: words, to: q.get('l'), ...(voice && { voice }) }), headers = new Headers({ 'x-eaves': request.headers.get('x-eaves') ?? '', 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) })
  for (const name of ['origin', 'host', 'x-real-ip']) { const v = request.headers.get(name); if (v) headers.set(name, v) }
  const reply = await handle(new Request(new URL('/api/gateway?path=text-to-speech', request.url), { method: 'POST', headers, body }), take)
  if (!reply.ok) return reply
  const { audios, by } = (await reply.json()) as { audios: string[]; by?: string }, sound = audios[0]!, to = q.get('l')!
  // A stand-in for a voice that is only resting is kept for minutes, not for a year.
  const keep = by && (to === 'en-IN' || canVoice(to)) ? 'public, max-age=300, s-maxage=300' : 'public, max-age=604800, s-maxage=31536000'
  return new Response(Buffer.from(sound, 'base64'), { headers: { 'content-type': sound.startsWith('UklGR') ? 'audio/wav' : 'audio/mpeg', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff', 'cache-control': keep, 'x-voice': by ?? 'sarvam', 'access-control-expose-headers': 'x-voice' } })
}
