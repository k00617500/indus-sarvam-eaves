import * as SecureStore from 'expo-secure-store'
// The phone's keystore, only when asked to remember. Otherwise held until the app closes.
let session = ''
export const loadKey = async () => session || ((await SecureStore.getItemAsync('sarvam-key')) ?? '')
export const clearKey = async () => { session = ''; await SecureStore.deleteItemAsync('sarvam-key') }
export const saveKey = async (key: string, remember: boolean) => {
  await clearKey()
  if (remember) await SecureStore.setItemAsync('sarvam-key', key)
  else session = key
}
