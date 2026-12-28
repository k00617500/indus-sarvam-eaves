import { describe, expect, it, vi } from 'vitest'

vi.mock('../src/platform/documents.web', () => ({ render: vi.fn() }))
vi.mock('../src/design/ui', () => ({ Row: () => null, Button: () => null, T: () => null }))
vi.mock('../src/providers/sarvam', async importOriginal => {
  const actual = await importOriginal<typeof import('../src/providers/sarvam')>()
  return { ...actual, convert: vi.fn() }
})

import { translatePages } from '../src/features/DocumentPreview.web'
import { convert, SarvamError } from '../src/providers/sarvam'

describe('document translation batches', () => {
  it('splits a rejected batch and preserves region order', async () => {
    vi.mocked(convert).mockImplementation(async data => {
      const input = JSON.parse(data.input) as string[]
      if (input.length > 1) throw new SarvamError('invalid batch', 502)
      return { text: JSON.stringify(input.map(text => 'translated ' + text)) }
    })
    const pages = [[{ text: 'first' }, { text: 'second' }]]
    const output = await translatePages(pages, 'en', 'fr', new AbortController().signal, () => {})
    expect(output[0]!.map(item => item.translated)).toEqual(['translated first', 'translated second'])
    expect(pages).toEqual([[{ text: 'first' }, { text: 'second' }]])
  })
  it('does not retry quota failures', async () => {
    vi.mocked(convert).mockReset().mockRejectedValue(new SarvamError('limit', 429))
    await expect(translatePages([[{ text: 'one' }, { text: 'two' }]], 'en', 'fr', new AbortController().signal, () => {})).rejects.toMatchObject({ status: 429 })
    expect(convert).toHaveBeenCalledTimes(1)
  })
})
