/** Phones without a browser have no hardware keys to follow. */
export const onKeys = (_run: (key: string) => void) => () => {}
/** Remembers for this app session that the PIN was entered. */
let open = false
export const stayOpen = (yes: boolean) => { open = yes }
export const isOpen = () => open
