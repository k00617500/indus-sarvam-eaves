/** Passes scanned text to the translator in memory, so it never appears in an address or in history. */
let waiting: { text: string; from: string } | null = null
export const handOff = (text: string, from: string) => { waiting = { text, from } }
export const peek = () => waiting
export const taken = () => { waiting = null }
