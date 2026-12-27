import { describe, expect, it } from 'vitest'
import { episodes, summaries, homeCode, firstHello } from '../src/content/episodes'
import { groupOf } from '../src/design/menu'

describe('Audiobook', () => {
  it('has one unique summary per episode', () => {
    expect(episodes.length).toBe(29)
    expect(summaries).toHaveLength(episodes.length)
    expect(new Set(summaries).size).toBe(episodes.length)
    expect(summaries.every(text=>text.trim().length>0)).toBe(true)
  })
  it('fits every starter turn inside the speech limit', () => {
    expect(firstHello.every(line=>line.length>0 && line.length<=1000)).toBe(true)
  })
  it('keeps the two spoken languages distinct', () => {
    expect(homeCode('English','en')).not.toBe('en')
    expect(homeCode('English','hi-IN')).toBe('en')
  })
  it('sits between Phrasebook and Signs in Learn', () => {
    expect(groupOf('/app/audiobook').places.map(p=>p.label)).toEqual(['Practice','Phrasebook','Audiobook','Signs'])
  })
})
