/**
 * The only server eaves has. It adds the Sarvam key, which never reaches the browser, and stops at
 * 100 calls a day in total and 10 a minute per visitor. It stores counters, never clips or text.
 */
import { handle } from '../worker/gateway'
import { BlobNotFoundError, BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { reserve, type Counter } from '../worker/policy'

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

/** The write only succeeds if nobody else counted in between, so two visitors cannot share the last call. */
async function take(visitor: string, units = 1): Promise<'ok' | 'day' | 'minute'> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { state, etag } = await read()
    const next = reserve(state, Date.now(), visitor, units)
    if (typeof next === 'string') return next as 'day' | 'minute'
    try {
      await put(COUNTER, JSON.stringify(next), { access: 'private', contentType: 'application/json', ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}) })
      return 'ok'
    } catch (e) {
      // Only a lost race is retried. A first write has no tag, so it fails differently.
      if (etag && !(e instanceof BlobPreconditionFailedError)) throw e
      if (!etag && attempt > 1) throw e
      await new Promise(r => setTimeout(r, 40 + Math.random() * 120))
    }
  }
  // Could not count it, so it is not spent.
  return 'minute'
}

export const POST = (request:Request)=>handle(request,take)
export const OPTIONS = POST
