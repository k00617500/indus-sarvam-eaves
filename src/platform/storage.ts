import Storage from 'expo-sqlite/kv-store'
// SQLite on the phone.
export const loadData = () => Storage.getItem('eaves')
export const saveData = (json: string) => Storage.setItem('eaves', json)
export const wipeData = async () => { for (const key of await Storage.getAllKeys()) if (key.startsWith('eaves')) await Storage.removeItem(key) }

export const loadPosts = () => Storage.getItem('eaves-posts')
export const savePosts = (json: string) => Storage.setItem('eaves-posts', json)

/** Sound is kept apart from the rest, so saving progress stays quick. */
export const loadItem = (key: string) => Storage.getItem('eaves-' + key)
export const saveItem = (key: string, value: string) => Storage.setItem('eaves-' + key, value)
export const dropItem = (key: string) => Storage.removeItem('eaves-' + key).then(() => {})
