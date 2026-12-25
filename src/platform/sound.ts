export type Cue = 'right' | 'wrong' | 'start' | 'stop' | 'flip' | 'done'
/** Phones stay quiet for now. The web version plays short tones. */
export const play = (_: Cue) => {}
export const setSound = (_: boolean) => {}
