import { expect, it } from 'vitest'
import { levelOf, matchLevel } from '../src/core/loudness'
import { wavOf } from '../src/core/clip'

const b64 = (bytes: ArrayBuffer) => btoa(Array.from(new Uint8Array(bytes), b => String.fromCharCode(b)).join(''))
const tone = (volume: number) => b64(wavOf(Float32Array.from({ length: 16000 }, (_, i) => Math.sin(i / 6) * volume)))
const rms = (text: string) => levelOf(Uint8Array.from(atob(text), c => c.charCodeAt(0)))!.rms

it('speaks as loud as the recording', () => {
  const soft = tone(.2), loud = tone(.5)
  expect(rms(matchLevel(loud, soft))).toBeCloseTo(rms(soft), 2)
  expect(rms(matchLevel(soft, loud))).toBeCloseTo(rms(loud), 2)
  expect(matchLevel('bm90IGEgd2F2', soft)).toBe('bm90IGEgd2F2')
})
