/// <reference types="node" />
import { describe, expect, it } from 'vitest'
import { allowedTask } from '../worker/convert'
import { curriculum, meaningFor } from '../src/core/curriculum'
import { EMPTY } from '../src/core/data'
import { PHRASES, PACKS } from '../src/content/phrases'

describe('document gateway', () => {
  it('restricts uploads to page-sized JPEG payloads', () => {
    const input = 'data:image/jpeg;base64,/9j/AA=='
    expect(allowedTask('/convert',{ mode:'Parse', input })).toBe(true)
    expect(allowedTask('/convert',{ mode:'Parse', input:'https://example.com' })).toBe(false)
    expect(allowedTask('/convert',{ mode:'Parse', input:input.repeat(95000) })).toBe(false)
  })
  it('bounds fields and uses a known translation target', () => {
    const run = (mode:string,to:string) => allowedTask('/convert',{mode,to,input:'Invoice 248'})
    expect(run('Translate','hi-IN')).toBe(true)
    expect(run('Translate','unknown')).toBe(false)
    expect(run('Extract','x'.repeat(301))).toBe(false)
    expect(run('Classify','')).toBe(false)
    expect(run('Split','')).toBe(true)
    expect(run('Unknown','test')).toBe(false)
  })
})
describe('personal practice', () => {
  it('changes the set by language and level while keeping review stable during a session', () => {
    const first = curriculum(EMPTY,'hi-IN')
    expect(first).toEqual(curriculum(EMPTY,'hi-IN'))
    expect(first.focus).not.toEqual(curriculum(EMPTY,'hi-IN',35).focus)
    const attempts = Array.from({length:8},(_,at) => ({at,id:'p'+at,lang:'hi-IN' as const,mode:'produce' as const,correct:true,assisted:false,scene:null}))
    const data = { ...EMPTY, attempts }
    expect(curriculum(data,'hi-IN').level).toBe(2)
    expect(curriculum(data,'fr').level).toBe(1)
    expect(meaningFor({...data,profile:{...data.profile,native:'Hindi'}},'en')(PHRASES[0]!)).toBe(PACKS['hi-IN']![PHRASES[0]!.id]!.native)
  })
  it('accepts only levels and topics from the app', () => {
    const task = (level:number) => allowedTask('/examples',{level,to:'fr',topic:'greet'})
    expect(task(1)).toBe(true)
    expect(task(51)).toBe(false)
  })
})
