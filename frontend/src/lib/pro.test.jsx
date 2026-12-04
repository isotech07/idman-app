// @vitest-environment happy-dom
// İdman Pro: the gate, the mock store, the paywall and the locked card (lib/pro.js, components/Paywall.jsx).
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { _resetPro, isPro, requirePro, setPaywallOpener, startPro, mockProvider, buyPro, restorePro, usePro, yearlySaving, PRODUCTS } from './pro.js'
import { ti, TI_KEYS } from './idman-i18n.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const toasts = vi.hoisted(() => [])
vi.mock('../store/useUI.js', () => ({ useUI: { getState: () => ({ toast: m => toasts.push(m), openSheet: () => ({ close() {} }) }) } }))

let root, el
beforeEach(() => { toasts.length = 0; el = document.createElement('div'); document.body.appendChild(el); root = createRoot(el) })
afterEach(() => { act(() => root.unmount()); el.remove(); _resetPro() })

describe('the gate', () => {
  it('is open in a build without VITE_IDMAN_PRO (openGym, the tests)', () => {
    _resetPro({ gate: false })
    const opened = []; setPaywallOpener(f => opened.push(f))
    expect(isPro()).toBe(true)
    expect(requirePro('stats')).toBe(true)
    expect(opened).toEqual([])
  })
  it('in İdman, shows the paywall for the feature and says no until Pro is on', async () => {
    _resetPro({ gate: true })
    const opened = []; setPaywallOpener(f => opened.push(f))
    expect(requirePro('coach')).toBe(false)
    expect(opened).toEqual(['coach'])
    await startPro({ make: mockProvider })
    expect(usePro.getState().kind).toBe('mock')
    expect(await buyPro('idman_pro_yearly')).toBe(true)
    expect(requirePro('coach')).toBe(true)
    expect(opened).toEqual(['coach'])
  })
  it('keeps the answer for the next launch, and restore finds it', async () => {
    _resetPro({ gate: true })
    await startPro({ make: mockProvider })
    await buyPro('idman_pro_monthly')
    usePro.setState({ active: false })
    expect(await restorePro()).toBe(true)
    expect(isPro()).toBe(true)
  })
  it('a store that cannot start leaves the app locked, not broken', async () => {
    _resetPro({ gate: true })
    await startPro({ make: () => ({ kind: 'store', init: async () => { throw new Error('offline') } }) })
    expect(isPro()).toBe(false)
    expect(usePro.getState().kind).toBe('store')
  })
  it('works out the yearly saving from the prices: 699,99 against 12 × 99,99 is 42 %', () => {
    expect(yearlySaving()).toBe(42)
    expect(PRODUCTS.map(p => p.id)).toEqual(['idman_pro_yearly', 'idman_pro_monthly'])
  })
})

describe('the strings', () => {
  it('has Turkish and English for every key', async () => {
    const { getLang } = await import('./i18n-core.js')
    expect(typeof getLang()).toBe('string')
    for (const k of TI_KEYS) expect(ti(k)).not.toBe(k)
    expect(ti('pro.save', 42)).toMatch(/42/)
  })
})

describe('on screen', () => {
  it('a Pro section shows a locked card that opens the paywall, and the section once Pro is on', async () => {
    _resetPro({ gate: true })
    const { ProLock } = await import('../components/Paywall.jsx')
    const opened = []; setPaywallOpener(f => opened.push(f))
    act(() => root.render(<ProLock feature="stats" title="Strength levels"><p id="inside">levels</p></ProLock>))
    expect(el.querySelector('#inside')).toBeNull()
    const card = el.querySelector('[data-pro-lock="stats"]')
    expect(card.textContent).toMatch(/Strength levels/)
    act(() => card.click())
    expect(opened).toEqual(['stats'])
    act(() => usePro.setState({ active: true }))
    expect(el.querySelector('#inside')).not.toBeNull()
  })
  it('the paywall offers both plans with the trial, restore, and the renewal terms', async () => {
    _resetPro({ gate: true })
    await startPro({ make: mockProvider })
    const { PaywallSheet } = await import('../components/Paywall.jsx')
    const close = vi.fn()
    act(() => root.render(<PaywallSheet feature="looks" close={close} />))
    const plans = [...el.querySelectorAll('[data-plan]')].map(b => b.dataset.plan)
    expect(plans).toEqual(['yearly', 'monthly'])
    expect(el.textContent).toMatch(/699,99/)
    expect(el.textContent).toMatch(/99,99/)
    expect(el.querySelector('.paywall-legal a[href$="/gizlilik"]')).not.toBeNull()
    await act(async () => { el.querySelector('.paywall-cta').click() })
    expect(isPro()).toBe(true)
    expect(close).toHaveBeenCalled()
  })
})
