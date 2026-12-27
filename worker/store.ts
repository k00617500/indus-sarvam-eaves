import { BlobNotFoundError, BlobPreconditionFailedError, get, put } from '@vercel/blob'

/** One JSON file in private storage. Reads are shared for a few seconds, because free storage counts every read. */
export function store<X>(file: string, empty: X, fresh = 8000) {
  let kept: { value: X; etag?: string; at: number } | undefined
  const load = async () => {
    try {
      const found = await get(file, { access: 'private', useCache: false })
      // Compressed reads can return W/"version". Blob's conditional write expects "version".
      kept = found?.stream ? { value: JSON.parse(await new Response(found.stream).text()) as X, etag: found.blob.etag?.replace(/^W\//, ''), at: Date.now() } : { value: empty, at: Date.now() }
    } catch (e) { if (!(e instanceof BlobNotFoundError)) throw e; kept = { value: empty, at: Date.now() } }
    return kept
  }
  return {
    read: async () => (kept && Date.now() - kept.at < fresh ? kept.value : (await load()).value),
    /** Changes the file only if nobody else changed it in between, and tries again if someone did. */
    async change<R>(edit: (value: X) => { next: X; result: R } | { result: R }): Promise<R> {
      for (let attempt = 0; attempt < 6; attempt++) {
        const { value, etag } = await load(), out = edit(value)
        if (!('next' in out) || out.next === value) return out.result
        try {
          const saved = await put(file, JSON.stringify(out.next), { access: 'private', contentType: 'application/json', ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}) })
          kept = { value: out.next, etag: saved.etag, at: Date.now() }
          return out.result
        } catch (e) {
          kept = undefined
          if (etag ? !(e instanceof BlobPreconditionFailedError) : attempt > 1) throw e
          await new Promise(r => setTimeout(r, 40 + Math.random() * 150))
        }
      }
      throw new Error('busy')
    },
  }
}
