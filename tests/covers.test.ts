import { describe, expect, it } from 'vitest'
import { coverSheet, coverTile, episodeColors } from '../src/content/covers'
import { coverArt, COVERS } from '../src/content/coverArt'
import { episodes } from '../src/content/episodes'

describe('episode covers', () => {
  it('has a distinct visual treatment for every episode', () => {
    expect(COVERS).toBe(episodes.length)
    expect(episodeColors).toHaveLength(episodes.length)
    expect(new Set(episodes.map((_, i) => coverArt(i))).size).toBe(episodes.length)
    // Every colour letter was turned into a colour.
    expect(episodes.every((_, i) => !/(fill|stroke)="[A-Z]"/.test(coverArt(i)))).toBe(true)
  })
  it('selects regional art for language variants and a world fallback', () => {
    expect([coverSheet('it-IT'), coverTile('it-IT')]).toEqual([0, 0])
    expect([coverSheet('pt-BR'), coverTile('pt-BR')]).toEqual([1, 3])
    expect([coverSheet('fil-PH'), coverTile('fil-PH')]).toEqual([0, 1])
    expect([coverSheet('zu'), coverTile('zu')]).toEqual([0, 5])
  })
})
