// @vitest-environment happy-dom
// İdman: the language list (first screen and Settings) starts with Turkish, then the rest in order.
import { describe, it, expect } from 'vitest'
import { languageOptions } from './LanguageChip.jsx'

describe('languageOptions (İdman)', () => {
  it('puts Türkçe first and keeps every language once', () => {
    const opts = languageOptions()
    expect(opts[0]).toMatchObject({ value: 'tr', label: 'Türkçe' })
    expect(opts[1].value).toBe('en')
    expect(new Set(opts.map(o => o.value)).size).toBe(opts.length)
  })
})
