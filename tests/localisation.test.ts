import { expect,it } from 'vitest'
import { animalWave } from '../src/core/animalAudio'
import { ANIMALS } from '../src/core/animals'
import { LANGUAGES } from '../src/core/places'
import regions from '../src/core/regions.json'
import { castFor,localTitle } from '../src/content/cast'
import { parseDialogue } from '../src/core/dialogue'

it('has artwork regions and local hosts for every learning language',()=>{
  for(const code of Object.keys(LANGUAGES)){
    expect(regions).toHaveProperty(code.split('-')[0]!)
    expect(castFor(code)).toHaveLength(3)
  }
  expect(localTitle('A first hello','zh')).toContain('Beijing')
  expect(castFor('zh')).not.toEqual(castFor('hi-IN'))
})
it('keeps Mandarin and Hindi speech distinct in either direction',()=>{
  const turns=Array.from({length:10},(_,i)=>i%2?'T: 你好':'H: नमस्ते')
  expect(parseDialogue(turns,'hi-IN','zh').languages.slice(0,2)).toEqual(['hi-IN','zh'])
  expect(parseDialogue(turns.map(s=>s.replace(/^H:/,'t:').replace(/^T:/,'H:').replace(/^t:/,'T:')),'zh','hi-IN').languages[1]).toBe('zh')
  expect(()=>parseDialogue(turns.map(s=>s.replace('你好','ni hao')),'hi-IN','zh')).toThrow()
})
it('makes audible PCM for each animal',()=>{
  for(const animal of ANIMALS){
    const data=animalWave(animal)
    expect(String.fromCharCode(...new Uint8Array(data,0,4))).toBe('RIFF')
    expect(new Int16Array(data,44).some(v=>Math.abs(v)>400)).toBe(true)
  }
})
