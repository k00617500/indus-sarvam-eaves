import type { Frame } from '../core/handBody'
import { FlatHands, type StageHand } from './HandShape'

export { FlatHands as HandStage } from './HandShape'
export function HandStill({ hands, frame, size, name }: { hands: readonly StageHand[]; frame: Frame; size: number; name: string }) { return <FlatHands hands={hands} frame={frame} width={size} height={size} label="" name={name} /> }
