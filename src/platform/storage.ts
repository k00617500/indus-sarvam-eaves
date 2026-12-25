import Storage from 'expo-sqlite/kv-store'
// SQLite on the phone.
export const loadData = () => Storage.getItem('eaves')
export const saveData = (json: string) => Storage.setItem('eaves', json)
export const wipeData = async () => { await Storage.removeItem('eaves') }
