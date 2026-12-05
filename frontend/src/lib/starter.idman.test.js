// İdman: starter routines get Turkish names on a Turkish phone; every starter plan is covered.
import { describe, it, expect } from 'vitest'
import { starterName, TR_NAMES } from './starter.js'
import { STARTER_PLANS, AWAY_PLANS } from '../../../api/coach/core/starter-plans.js'

const allNames = () => {
  const out = new Set()
  const walk = o => { if (Array.isArray(o)) { if (typeof o[0] === 'string' && typeof o[1] === 'string' && Array.isArray(o[3])) out.add(o[1]); else o.forEach(walk) } else if (o && typeof o === 'object') Object.values(o).forEach(walk) }
  walk(STARTER_PLANS); walk(AWAY_PLANS)
  return [...out]
}

describe('starterName (İdman)', () => {
  it('names the routines in Turkish on a Turkish phone, in İdman only', () => {
    expect(starterName('Push Day', 'tr', true)).toBe('İtme Günü')
    expect(starterName('Push Day', 'en', true)).toBe('Push Day')
    expect(starterName('Push Day', 'tr', false)).toBe('Push Day')
  })
  it('has a Turkish name for every starter routine (5×5 stays as it is)', () => {
    const names = allNames()
    expect(names.length).toBeGreaterThan(10)
    for (const n of names) if (!/^5×5/.test(n)) expect(TR_NAMES[n], n).toBeTruthy()
  })
})
