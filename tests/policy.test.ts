import { expect, it } from 'vitest'
import { reserve, requestFor, type Counter } from '../worker/policy'
it('caps the rolling minute even across UTC midnight', () => {
  let state: Counter | null = null
  for (let i = 0; i < 10; i++) state = reserve(state,86399000,'one') as Counter
  expect(reserve(state,86400000,'one')).toBe('minute')
  expect(reserve(state,86400000,'two')).toMatchObject({used:1})
  expect(reserve(state,86459000,'one')).toMatchObject({used:1})
})
it('counts across visitors and resets at midnight', () => {
  let state: Counter | null = null
  for (let i=0;i<100;i++) state = reserve(state,10,String(i)) as Counter
  expect(reserve(state,60020,'new')).toBe('day')
  expect(reserve(state,86400000,'new')).toMatchObject({used:1})
})
it('accepts only limited tasks with server-selected models', () => {
  const sample = {input:'Hello',from:'en-IN',to:'hi-IN',model:'other'}
  expect(requestFor('/translate',sample)?.body.model).toBe('mayura:v1')
  expect(requestFor('/world',{...sample,to:'ja'})?.body.model).toBe('sarvam-105b')
  expect(requestFor('/terms',{...sample,from:'hi-IN'})?.body.model).toBe('sarvam-105b')
  expect(requestFor('/text-to-speech',sample)?.body.model).toBe('bulbul:v4-flash')
  expect(requestFor('/v2/chat/completions',sample)).toBeUndefined()
  expect(requestFor('/translate',{...sample,input:'x'.repeat(1001)})).toBeUndefined()
})
