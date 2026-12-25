// Kept for this tab only unless the person asks to remember it.
export const loadKey = async () => sessionStorage.getItem('sarvam-key') ?? localStorage.getItem('sarvam-key') ?? ''
export const clearKey = async () => { sessionStorage.removeItem('sarvam-key'); localStorage.removeItem('sarvam-key') }
export const saveKey = async (key: string, remember: boolean) => {
  await clearKey()
  ;(remember ? localStorage : sessionStorage).setItem('sarvam-key', key)
}
