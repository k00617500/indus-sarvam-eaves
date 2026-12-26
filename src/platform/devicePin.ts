import * as SecureStore from 'expo-secure-store'
const key = 'eaves-device-lock-v1'
export const hasPin = async () => !!await SecureStore.getItemAsync(key)
export const checkPin = async (pin: string) => pin === await SecureStore.getItemAsync(key)
export const setPin = (pin: string) => SecureStore.setItemAsync(key, pin, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY })
export const clearPin = () => SecureStore.deleteItemAsync(key)
