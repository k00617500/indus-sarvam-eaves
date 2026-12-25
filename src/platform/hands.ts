import type { HandLandmarker } from '@mediapipe/tasks-vision'

export type Hands = Pick<HandLandmarker, 'detectForVideo'>
type Kit = typeof import('@mediapipe/tasks-vision')
let hands: Promise<Hands> | undefined
/** Loads the hand tracker from our own address, once, the first time the sign camera opens. Web only. */
export const loadHands = () => hands ??= (async () => {
  const base = (process.env.EXPO_BASE_URL ?? '') + '/hands', at = globalThis as unknown as { eavesHands?: Kit }
  if (!at.eavesHands) await new Promise<void>((done, fail) => {
    addEventListener('eaves-hands', () => done(), { once: true })
    const script = Object.assign(document.createElement('script'), { type: 'module', src: base + '/start.js' })
    script.onerror = () => fail(new Error('hands'))
    document.head.append(script)
  })
  const { FilesetResolver, HandLandmarker } = at.eavesHands!
  return HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(base), { baseOptions: { modelAssetPath: base + '/hand_landmarker.task' }, runningMode: 'VIDEO', numHands: 1 })
})().catch((e: unknown) => { hands = undefined; throw e })
