import { describe, expect, it } from 'vitest'
import { episodes, summaries, homeCode, firstHello } from '../src/content/episodes'
import { groupOf } from '../src/design/menu'
import { hostVoice } from '../src/content/cast'
import { kindOf } from '../src/core/voices'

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
  it('assigns the first and second host to the corresponding voice pools', () => {
    for (const lang of ['en','fr','hi-IN','it','tl','ja','zu']) {
      expect(kindOf(hostVoice(lang, 0))).toBe('woman')
      expect(kindOf(hostVoice(lang, 1))).toBe('man')
    }
  })
  it('sits between Phrasebook and Signs in Learn', () => {
    expect(groupOf('/app/audiobook').places.map(p=>p.label)).toEqual(['Practice','Phrasebook','Audiobook','Signs'])
  })
})
