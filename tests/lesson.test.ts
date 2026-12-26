import { it, expect, vi } from 'vitest'
import { generateLesson, readLesson, topicFor } from '../worker/lesson'
import { SCENE_IDS, PHRASES } from '../src/content/phrases'
import { lens } from '../src/motion/geo'

it('allows only known topics and languages missing local phrases', () => {
  expect(topicFor('hi-IN','market')).toBeUndefined()
  expect(topicFor('od-IN','free prompt')).toBeUndefined()
  expect(topicFor('__proto__','market')).toBeUndefined()
  for (const lang of ['od-IN','gu-IN','pa-IN','ml-IN']) {
    expect(SCENE_IDS.flatMap(s=>topicFor(lang,s)!.phrases)).toHaveLength(PHRASES.length)
  }
})
const topic = topicFor('od-IN','market')!
const lines = Object.fromEntries(topic.phrases.map(p=>[p.id,{native:'ଦାମ',roman:'daam'}]))
it('refuses a partial response or the wrong script', () => {
  expect(()=>readLesson(topic,'{}')).toThrow()
  expect(()=>readLesson(topic,JSON.stringify(lines).replace('ଦାମ','invalid'))).toThrow()
  expect(readLesson(topic,JSON.stringify(lines))).toEqual(lines)
})
it('charges a retry and keeps credentials separate on fallback', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify(lines)}}]}))
  vi.stubGlobal('fetch',fetch)
  try {
    const next = vi.fn(async ()=>'ok' as const)
    expect(await generateLesson(topic,'test-a','test-b',next)).toEqual({by:'sarvam',lines})
    expect(next).toHaveBeenCalledOnce()
    expect(JSON.stringify(fetch.mock.calls[0])).not.toContain('test-b')
    expect(JSON.stringify(fetch.mock.calls[1])).not.toContain('test-a')
    fetch.mockResolvedValueOnce(new Response('',{status:429}))
    expect(await generateLesson(topic,'test-a','test-b',async ()=>'day')).toBe('day')
    expect(fetch).toHaveBeenCalledTimes(3)
  } finally { vi.unstubAllGlobals() }
})
it('keeps zoomed points on the sphere and reverses the lens for taps',()=>{
  const q=lens(.3,.4,Math.sqrt(.75),2.8)
  expect(Math.hypot(q.x,q.y,q.z)).toBeCloseTo(1)
  const p=lens(q.x,q.y,q.z,1/2.8)
  expect(p.x).toBeCloseTo(.3)
  expect(p.y).toBeCloseTo(.4)
  expect(lens(.8,0,.6,2.8).z).toBeLessThan(0)
})
