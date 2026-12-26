import { loadItem, saveItem, dropItem } from './storage'

const key = 'device-lock-v1'
const digest = async (pin: string, salt: string) => {
  const utf = new TextEncoder()
  const material = await crypto.subtle.importKey('raw', utf.encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', iterations:600000, salt:utf.encode(salt)}, material, 256)
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
export const hasPin = async () => !!await loadItem(key)
export async function checkPin(pin: string) {
  const row = await loadItem(key)
  if (!row) return false
  const {salt, hash} = JSON.parse(row)
  return hash === await digest(pin, salt)
}
export async function setPin(pin: string) {
  const salt = crypto.randomUUID()
  await saveItem(key, JSON.stringify({salt, hash:await digest(pin, salt)}))
}
export const clearPin = () => dropItem(key)
