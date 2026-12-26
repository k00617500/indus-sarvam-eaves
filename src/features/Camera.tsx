/** Phones open their own camera app instead. */
export const liveCamera = false
export interface Shot { uri: string; width: number; height: number }
export function Camera(_: { onShot: (s: Shot) => void; onClose: () => void; onChoose?: () => void }) { return null }
