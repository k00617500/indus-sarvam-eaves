import { homeCode,firstHello } from '../src/content/episodes'
import { hostsFor } from '../src/content/cast'
import { alignedPairs,passages } from '../src/core/reading'
import { regionOf } from '../src/core/voices'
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
  expect(parseDialogue(turns.slice().reverse().map(s=>s.replace(/^H:/,'t:').replace(/^T:/,'H:').replace(/^t:/,'T:')),'zh','hi-IN').languages[0]).toBe('zh')
  expect(()=>parseDialogue(turns.map(s=>s.replace('你好','ni hao')),'hi-IN','zh')).toThrow()
})
it('makes audible PCM for each animal',()=>{
  for(const animal of ANIMALS){
    const data=animalWave(animal)
    expect(String.fromCharCode(...new Uint8Array(data,0,4))).toBe('RIFF')
    expect(new Int16Array(data,44).some(v=>Math.abs(v)>400)).toBe(true)
  }
})

it('uses the primary language for narration and switches the teaching host',()=>{
  expect(homeCode('Filipino','it',['English'])).toBe('tl')
  expect(homeCode('Hiligaynon (Ilonggo)','it')).toBe('hil')
  expect(homeCode('Italian','it',['Filipino'])).toBe('tl')
  expect(hostsFor('tl','it')).toEqual(['Luisa','Luca','Rome'])
  expect(hostsFor('it','tl')).toEqual(['Giulia','Paolo','Manila'])
  expect(regionOf('Filipino')).toBe('PH')
  expect(regionOf('Indian')).toBe('IN')
  expect(firstHello.every((s,i)=>/\p{Script=Devanagari}/u.test(s)===(i%2===0))).toBe(true)
})
it('preserves page numbers and rejects incomplete or reordered translations',()=>{
  const lines=passages(['One. Two!','三。四。','a'.repeat(1000)])
  expect(lines.slice(0,4).map(l=>l.page)).toEqual([1,1,2,2])
  expect(lines.every(l=>l.source.length<=440)).toBe(true)
  const pair={spoken:'Ciao',subtitle:'Kumusta',index:0}
  expect(alignedPairs([pair],1)).toEqual([pair])
  expect(()=>alignedPairs([pair],2)).toThrow()
  expect(()=>alignedPairs([{...pair,index:1}],1)).toThrow()
})
