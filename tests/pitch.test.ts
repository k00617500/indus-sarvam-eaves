import { expect, it } from 'vitest'
import { voicePitch } from '../src/core/pitch'
it('measures mic frequency without inventing a pitch for silence',()=>{
  for (const hz of [90, 175, 220, 330]) {
    const data=Float32Array.from({length:4096},(_,i)=>.2*Math.sin(2*Math.PI*i*hz/48000))
    expect(Math.abs(voicePitch(data,48000)-hz)).toBeLessThan(6)
  }
  expect(voicePitch(new Float32Array(4096),48000)).toBe(0)
})
