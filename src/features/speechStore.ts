import { dropItem, loadItem, saveItem } from '../platform/storage'

/** Speech already made is kept on the device, so the same words play at once next time and use no calls. */
const KEEP = 80, INDEX = 'say-index'
const index = async () => { try { return JSON.parse(await loadItem(INDEX) || '[]') as string[] } catch { return [] } }
export const kept = (id: string) => loadItem(id).then(v => v ?? '', () => '')
let queue = Promise.resolve()
export function store(id: string, base64: string) {
  if (base64.length > 700_000) return
  queue = queue.then(async () => {
    const ids = [...(await index()).filter(x => x !== id), id]
    await saveItem(id, base64)
    for (const old of ids.splice(0, Math.max(0, ids.length - KEEP))) await dropItem(old)
    await saveItem(INDEX, JSON.stringify(ids))
  }).catch(() => {})
}
