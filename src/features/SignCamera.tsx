import type { Glimpse } from '../core/signPhrases'

export interface SignProps { /** Called for each picture, with the hands found, two at most. */ onHands: (hands: readonly Glimpse[], at: number) => void; onClose: () => void; /** Fixed size, for a phone. Without it the picture fills the width. */ box?: { width: number; height: number } }
/** The hand tracker runs in the browser version only. */
export const signCamera = false
export function SignCamera(_: SignProps) { return null }
