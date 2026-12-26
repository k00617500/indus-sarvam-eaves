import { demoAccount } from './account'
import { isDemo } from './demo'
// IndexedDB in the browser.
function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  // The preview shares this origin with the real app, so it must never touch the visitor's own data.
  if (isDemo) return Promise.resolve(undefined as T)
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(demoAccount() ? `eaves-demo-${demoAccount()}` : 'eaves', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('kv')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const tx = open.result.transaction('kv', mode)
      const req = work(tx.objectStore('kv'))
      tx.oncomplete = () => { open.result.close(); resolve(req.result as T) }
      tx.onerror = () => reject(tx.error)
    }
  })
}
export const loadData = () => run<string | undefined>('readonly', s => s.get('data')).then(v => v ?? null)
export const saveData = (json: string) => run<void>('readwrite', s => s.put(json, 'data'))
export const wipeData = () => run<void>('readwrite', s => s.clear())

export const loadPosts = () => run<string | undefined>('readonly', s => s.get('posts'))
export const savePosts = (json: string) => run<void>('readwrite', s => s.put(json, 'posts'))

/** Sound is kept apart from the rest, so saving progress stays quick. */
export const loadItem = (key: string) => run<string | undefined>('readonly', s => s.get(key)).then(v => v ?? null)
export const saveItem = (key: string, value: string) => run<void>('readwrite', s => s.put(value, key))
export const dropItem = (key: string) => run<void>('readwrite', s => s.delete(key))
