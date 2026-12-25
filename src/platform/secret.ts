import * as SecureStore from 'expo-secure-store'
export const clearKey = async () => SecureStore.deleteItemAsync('sarvam-key')
