import { describe, expect, it } from 'vitest'
import { demoData, demoPosts } from '../src/core/demoData'
import { parseData } from '../src/core/data'
import { readPost } from '../src/core/posts'

describe('demo account', () => {
  it('has something for every module, and survives saving and loading', () => {
    const now = Date.UTC(2026, 11, 26, 12), made = demoData(now), back = parseData(JSON.stringify(made))!
    for (const key of ['attempts', 'saved', 'history', 'taught', 'spots', 'visited', 'signs', 'heard'] as const) { expect(back[key].length, key).toBeGreaterThan(0); expect(back[key].length, key).toBe(made[key].length) }
    for (const key of ['skills', 'scenes', 'coach', 'days', 'ladder', 'words', 'fixes'] as const) expect(Object.keys(back[key]).length, key).toBe(Object.keys(made[key]).length)
    expect(back.profile).toMatchObject({ handle: 'DemoLearner', hand: 'right', target: 'hi-IN' })
    expect(Object.keys(back.days).length).toBeGreaterThan(20)
    expect(demoPosts(now).map(readPost).every(Boolean)).toBe(true)
  })
})
