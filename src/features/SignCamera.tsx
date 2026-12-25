import type { Points } from '../core/signs'

export interface SignProps { /** Called for each picture, with the hand found or null. */ onHand: (hand: Points | null) => void; onClose: () => void }
/** The hand tracker runs in the browser version only. */
export const signCamera = false
export function SignCamera(_: SignProps) { return null }
