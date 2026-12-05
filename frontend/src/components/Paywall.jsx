// İdman Pro on screen: the paywall sheet, the PRO badge, the locked card that stands in for a Pro
// section, the route guard and the Settings row (lib/pro.js holds the state and the store).
import { useState } from 'react'
import { useUI } from '../store/useUI.js'
import { ti } from '../lib/idman-i18n.js'
import { usePro, PRO_FEATURES, PRODUCTS, priceOf, buyPro, restorePro, manageUrl, setPaywallOpener, yearlySaving, gatingOn, requirePro } from '../lib/pro.js'
import { platformNow } from '../lib/platform-now.js'
import Icon from './Icon.jsx'
import { Button, Row, Section } from './ui.jsx'
import '../idman.css'

// Only what Pro gives today (lib/pro.js PRO_FEATURES): a store paywall may not sell what is not there yet.
const ALL_FEATURES = [
  { id: 'stats', icon: 'chartLine', tint: 'var(--teal)' },
  { id: 'coach', icon: 'sparkles', tint: 'var(--purple)' },
  { id: 'sync', icon: 'cloud', tint: 'var(--indigo)' },
  { id: 'looks', icon: 'palette', tint: 'var(--orange)' },
]
const FEATURES = ALL_FEATURES.filter(f => PRO_FEATURES.includes(f.id))
export const TERMS_URL = 'https://idman.ismailozkan.dev/kosullar'
export const PRIVACY_URL = 'https://idman.ismailozkan.dev/gizlilik'

export function openPaywall(feature) {
  return useUI.getState().openSheet(close => <PaywallSheet feature={feature} close={close} />)
}
setPaywallOpener(openPaywall)

export function PaywallSheet({ feature, close }) {
  const { kind, busy, micros, prices } = usePro()
  const [plan, setPlan] = useState('idman_pro_yearly')
  // The phone app knows its shell; in a browser, an iPhone's means the App Store.
  const apple = platformNow() === 'ios' || (!platformNow() && /iPhone|iPad|iPod/.test(globalThis.navigator?.userAgent || ''))
  const store = apple ? 'App Store' : 'Google Play'
  // A real store shows plans only once it has priced them (no products yet, or offline: say so).
  const canBuy = kind === 'mock' || (kind === 'store' && Object.keys(prices || {}).length > 0)
  const save = yearlySaving({}, micros || {})
  const order = [FEATURES.find(f => f.id === feature), ...FEATURES.filter(f => f.id !== feature)].filter(Boolean)
  const buy = async () => {
    const ok = await buyPro(plan)
    useUI.getState().toast(ok ? ti('pro.thanks') : ti('pro.failed'))
    if (ok) close()
  }
  const restore = async () => {
    const on = await restorePro()
    useUI.getState().toast(on ? ti('pro.restored') : ti('pro.nothing'))
    if (on) close()
  }
  return <div className="paywall" data-paywall={feature || ''}>
    <div className="paywall-hero">
      <span className="paywall-mark" aria-hidden="true"><Icon name="crown" /></span>
      <h2>{ti('pro.title')}</h2>
      <p className="sub">{ti('pro.lead')}</p>
    </div>
    <ul className="paywall-list">
      {order.map(f => <li key={f.id} className={f.id === feature ? 'on' : ''}>
        <span className="lrow-i" style={{ '--tint': f.tint }}><Icon name={f.icon} /></span>
        <span><b>{ti('pro.f.' + f.id)}</b><small>{ti('pro.f.' + f.id + '.d')}</small></span>
      </li>)}
    </ul>
    {canBuy ? <>
      <div className="paywall-plans" role="radiogroup" aria-label={ti('pro.title')}>
        {PRODUCTS.map(p => <button key={p.id} type="button" role="radio" aria-checked={plan === p.id} className={'paywall-plan' + (plan === p.id ? ' on' : '')} onClick={() => setPlan(p.id)} data-plan={p.plan}>
          <span className="paywall-plan-t">{ti('pro.' + p.plan)}{p.plan === 'yearly' && save > 0 && <span className="paywall-save">{ti('pro.save', save)}</span>}</span>
          <span className="paywall-plan-p">{ti(p.plan === 'yearly' ? 'pro.perYear' : 'pro.perMonth', priceOf(p.id))}</span>
        </button>)}
      </div>
      <Button variant="primary" className="paywall-cta" disabled={busy} onClick={buy}>{ti('pro.trial')}</Button>
      <div className="paywall-then">{ti('pro.trial.then', ti(plan === 'idman_pro_yearly' ? 'pro.perYear' : 'pro.perMonth', priceOf(plan)))}</div>
      <button type="button" className="linkbtn paywall-restore" disabled={busy} onClick={restore}>{ti('pro.restore')}</button>
      <p className="paywall-legal">{ti('pro.legal', store)} <a href={TERMS_URL} target="_blank" rel="noreferrer">{ti('pro.terms')}</a> · <a href={PRIVACY_URL} target="_blank" rel="noreferrer">{ti('pro.privacy')}</a></p>
    </> : <p className="paywall-legal">{kind === 'none' ? ti('pro.webOnly') : ti('pro.unavailable')}</p>}
  </div>
}

/** The small PRO pill next to a locked row or button. */
export function ProBadge() {
  const active = usePro(s => s.active)
  if (active || !gatingOn()) return null
  return <span className="pro-badge" aria-label={ti('pro.title')}>PRO</span>
}

/** Children when Pro is on; otherwise a card that names the feature and opens the paywall. */
export function ProLock({ feature, title, children }) {
  const active = usePro(s => s.active)
  if (active) return children
  return <button type="button" className="card pro-lock" data-pro-lock={feature} onClick={() => requirePro(feature)}>
    <span className="pro-lock-i"><Icon name="lock" /></span>
    <span className="pro-lock-m"><b>{title}</b><small>{ti('pro.lock.d', title)}</small></span>
    <span className="pro-badge">PRO</span>
  </button>
}

/** A whole page behind Pro: the page when it is on, the paywall in its place when not. */
export function ProRoute({ feature, children }) {
  const active = usePro(s => s.active)
  if (active) return children
  return <div className="pro-route"><PaywallSheet feature={feature} close={() => history.back()} /></div>
}

/** An onClick that asks for Pro first. */
export const gated = (feature, fn) => (...a) => { if (requirePro(feature)) return fn(...a) }

/** Settings: Pro's status, the paywall, and where to manage the subscription. */
export function ProSettingsRow() {
  const { active } = usePro()
  if (!gatingOn()) return null
  const url = manageUrl()
  return <Section>
    <Row icon="crown" iconTint="var(--orange)" title={ti('pro.row')} subtitle={active ? ti('pro.active') : ti('pro.row.off')} accessory="chevron"
      onClick={() => active ? (url ? window.open(url, '_blank') : openPaywall()) : openPaywall()} value={active ? null : <span className="pro-badge">PRO</span>} />
  </Section>
}
