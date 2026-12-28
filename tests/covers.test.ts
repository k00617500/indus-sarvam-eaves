import { describe, expect, it } from 'vitest'
import { coverSheet, coverTile, episodeColors, episodeIcons } from '../src/content/covers'
import { episodes } from '../src/content/episodes'

describe('episode covers', () => {
  it('has a distinct visual treatment for every episode', () => {
    expect(episodeIcons).toHaveLength(episodes.length)
    expect(episodeColors).toHaveLength(episodes.length)
    expect(new Set(episodeIcons.map((icon, i) => `${icon}:${episodeColors[i]}`)).size).toBe(episodes.length)
  })
  it('selects regional art for language variants and a world fallback', () => {
    expect([coverSheet('it-IT'), coverTile('it-IT')]).toEqual([0, 0])
    expect([coverSheet('pt-BR'), coverTile('pt-BR')]).toEqual([1, 3])
    expect([coverSheet('fil-PH'), coverTile('fil-PH')]).toEqual([0, 1])
    expect([coverSheet('zu'), coverTile('zu')]).toEqual([0, 5])
  })
})
