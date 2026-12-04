// @vitest-environment happy-dom
// İdman: a fresh copy follows the phone's language even when no server ever answered /api/config.
import { describe, it, expect, beforeEach } from 'vitest'
import { effectiveLang } from './default-lang.js'

describe('effectiveLang without a server (İdman)', () => {
  beforeEach(() => { localStorage.clear() })
  it('a fresh copy on a Turkish phone is in Turkish', () => {
    expect(effectiveLang({ lang: 'en', langAuto: true }, null, ['tr-TR', 'en-US'])).toBe('tr')
  })
  it('an unsupported phone language falls back to English', () => {
    expect(effectiveLang({ lang: 'en', langAuto: true }, null, ['xx-YY'])).toBe('en')
  })
  it('a copy whose language was picked keeps it', () => {
    expect(effectiveLang({ lang: 'de' }, null, ['tr-TR'])).toBe('de')
  })
})
