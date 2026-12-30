import { it, expect, vi } from 'vitest'
import { generateLesson, readLesson, topicFor } from '../worker/lesson'
import { SCENE_IDS, PHRASES } from '../src/content/phrases'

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
  const fetch = vi.fn().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValueOnce(Response.json({candidates:[{content:{parts:[{text:JSON.stringify(lines)}]}}]}))
  vi.stubGlobal('fetch',fetch)
  vi.stubEnv('GEMINI_KEY','test-a')
  try {
    const next = vi.fn(async ()=>'ok' as const)
    expect(await generateLesson(topic,'test-a','test-b',next)).toEqual({by:'gemini',sure:.4,lines})
    expect(next).toHaveBeenCalledOnce()
    // Sarvam goes first for an Indian language.
    expect(String(fetch.mock.calls[0]![0])).toContain('api.sarvam.ai')
    expect(JSON.stringify(fetch.mock.calls[0])).not.toContain('test-a')
    expect(JSON.stringify(fetch.mock.calls[1])).not.toContain('test-b')
    fetch.mockResolvedValueOnce(new Response('',{status:429}))
    expect(await generateLesson(topic,'test-a','test-b',async ()=>'day')).toBe('day')
    expect(fetch).toHaveBeenCalledTimes(3)
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs() }
})
