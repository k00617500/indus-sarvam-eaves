/**
 * The only server eaves has. It adds the Sarvam key, which never reaches the browser, and stops at
 * about 500 calls a day in total and 30 a minute per visitor. It stores a count, never clips or text.
 */
import { handle } from '../worker/gateway'
import { clip } from '../worker/clip'
import { BlobNotFoundError, BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { merge, reserve, type Counter } from '../worker/policy'

export const config = { maxDuration: 60 }
const COUNTER = 'quota/counter.json'

async function read(): Promise<{ state: Counter | null; etag?: string }> {
  try {
    const found = await get(COUNTER, { access: 'private', useCache: false })
    if (!found?.stream) return { state: null }
    return { state: JSON.parse(await new Response(found.stream).text()) as Counter, etag: found.blob.etag }
  } catch (e) {
    if (e instanceof BlobNotFoundError) return { state: null }
    throw e
  }
}

/**
 * The free file store allows only a few thousand writes a month, far fewer than 500 calls a day would make,
 * so each running instance counts in memory and writes the total on its first call and then every BATCH calls.
 * A restarted instance can forget up to BATCH - 1 calls, which is why the daily limit is described as about 500.
 */
const BATCH = 10
let shared: Counter | null = null, loaded = false, saved = false, saving = false, pending = 0

async function save(day: number, pending: number) {
  const { state, etag } = await read(), next = merge(state, day, pending)
  await put(COUNTER, JSON.stringify(next), { access: 'private', contentType: 'application/json', ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}) })
  return next
}

async function take(visitor: string, units = 1): Promise<'ok' | 'day' | 'minute'> {
  if (!loaded) { shared = (await read()).state; loaded = true }
  const day = Math.floor(Date.now() / 86400000)
  if (shared && shared.day !== day) pending = 0
  const next = reserve(shared, Date.now(), visitor, units)
  if (typeof next === 'string') return next as 'day' | 'minute'
  shared = next; pending += units
  if (!saving && (!saved || pending >= BATCH)) {
    const counted = pending
    saving = true
    try {
      const stored = await save(day, counted)
      shared = { ...stored, recent: shared.recent }; pending -= counted; saved = true
    } catch (e) {
      // A lost race or a full store must not stop the call. It is counted again with the next batch.
      if (!(e instanceof BlobPreconditionFailedError)) console.error('quota not saved', (e as Error).name)
    } finally { saving = false }
  }
  return 'ok'
}

export const POST = (request:Request)=>handle(request,take)
/** Only the built-in lines can be fetched this way. See worker/clip.ts. */
export const GET = (request: Request) => clip(request, take)
export const OPTIONS = POST
