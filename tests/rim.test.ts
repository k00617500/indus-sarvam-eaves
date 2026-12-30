import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { rimOf } from '../src/core/rim'

it('knows how wide the flower borders are at every size', () => {
  expect(rimOf(320, 640)).toBe(13)
  expect(rimOf(390, 844)).toBeCloseTo(19.5)
  expect(rimOf(768, 1024)).toBe(35)
  expect(rimOf(1024, 768)).toBeCloseTo(46.08)
  expect(rimOf(1440, 900)).toBeCloseTo(100.8)
  expect(rimOf(844, 390)).toBeCloseTo(27.3)
})
it('follows the same rules as the stylesheet', () => {
  const css = readFileSync('public/garden.css', 'utf8')
  for (const rule of ['clamp(48px,7vw,14vh)', 'max-width:1250px){:root{--rim:4.5vw}', 'max-width:800px){:root{--rim:clamp(16px,5vw,35px)}', 'max-width:380px){:root{--rim:13px}', 'max-height:520px){:root{--rim:min(7vh,4vw)}']) expect(css).toContain(rule)
})
