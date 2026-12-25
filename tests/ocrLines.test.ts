import { expect, test } from 'vitest'
import { joinRows, readingOrder } from '../src/core/ocrLines'

test('puts Arabic in reading order and keeps numbers', () => {
  expect(readingOrder('لوخدلا عونمم')).toBe('ممنوع الدخول')
  expect(readingOrder('10:30 حوتفم')).toBe('مفتوح 10:30')
  expect(readingOrder('Exit 5')).toBe('Exit 5')
})
test('joins pieces of one row and leaves other rows alone', () => {
  const l = (text: string, box: number[]) => ({ text, confidence: .9, box })
  expect(joinRows([l('10:00', [.32, .1, .4, .2]), l('営業中', [.1, .1, .3, .2]), l('出口', [.1, .3, .3, .4]), l('far', [.8, .1, .9, .2])], 1).map(x => x.text)).toEqual(['営業中 10:00', 'far', '出口'])
})
