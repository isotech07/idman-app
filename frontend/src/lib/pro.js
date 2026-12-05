// İdman Pro: one auto-renewing subscription, monthly or yearly, with a 7-day free trial.
//
// What it unlocks (PRO_FEATURES): advanced stats, the AI coach, cloud sync and the colours and
// icons beyond İdman's own. Training, plans and every exercise animation stay free for everyone.
//
// The gate is on only in İdman builds (VITE_IDMAN_PRO=1 in .env.production and .env.development):
// openGym's own tests run without it and see everything unlocked, as upstream ships it.
//
// Where Pro comes from:
//   - the phone apps: the App Store / Google Play subscription (capacitor-plugin-cdv-purchase,
//     StoreKit 2 and Play Billing, imported only on a device). The store is asked again at every
//     launch; the last answer is kept so the app opens unlocked while offline.
//   - development (VITE_PRO_MOCK=1, or the demo): a mock store whose "purchase" just turns Pro on.
//   - the web build: nothing to buy there; the paywall points to the phone app.
import { create } from 'zustand'

const ENV = import.meta.env || {}
export const PRO_GATING = ENV.VITE_IDMAN_PRO === '1'
let gating = PRO_GATING
export const gatingOn = () => gating
export const PRO_MOCK = ENV.VITE_PRO_MOCK === '1' || ENV.VITE_DEMO === '1'
export const TRIAL_DAYS = 7
// İdman 1.0: what works on the phone alone. The Coach and cloud sync join once İdman's server runs.
export const PRO_FEATURES = ['stats', 'looks']
/** As created in App Store Connect and the Play Console (docs/IDMAN_PRO.md): one subscription group. */
export const PRODUCTS = [
  { id: 'idman_pro_yearly', plan: 'yearly', months: 12, mockPrice: '699,99 ₺', mockMicros: 699990000 },
  { id: 'idman_pro_monthly', plan: 'monthly', months: 1, mockPrice: '99,99 ₺', mockMicros: 99990000 },
]
const CACHE = 'idman_pro_v1'

const readCache = () => { try { return JSON.parse(globalThis.localStorage?.getItem(CACHE) || 'null') } catch { return null } }
const writeCache = v => { try { globalThis.localStorage?.setItem(CACHE, JSON.stringify(v)) } catch { /* private mode */ } }

const cached = readCache()
export const usePro = create(() => ({
  /** The subscription is on (or the gate is off in this build). */
  active: !gating || !!cached?.active,
  /** 'store' | 'mock' | 'none' (web) | null while starting. */
  kind: null,
  /** product id → price text as the store gives it */
  prices: {},
  busy: false,
}))

const setActive = (active, extra = {}) => {
  usePro.setState({ active: !gating || active, ...extra })
  writeCache({ active, at: Date.now() })
}
export const isPro = () => usePro.getState().active
export const priceOf = id => usePro.getState().prices[id] || PRODUCTS.find(p => p.id === id)?.mockPrice || ''

/** Yearly against twelve months, in whole percent, from the store's prices when it gave them. */
export function yearlySaving(prices = {}, micros = {}) {
  const m = micros.idman_pro_monthly ?? PRODUCTS[1].mockMicros, y = micros.idman_pro_yearly ?? PRODUCTS[0].mockMicros
  return m > 0 ? Math.max(0, Math.round((1 - y / (m * 12)) * 100)) : 0
}

// —— the store behind it ——
let provider = null

/** The mock store: in development and the demo. */
export function mockProvider() {
  return {
    kind: 'mock',
    async init() { return { prices: Object.fromEntries(PRODUCTS.map(p => [p.id, p.mockPrice])), micros: Object.fromEntries(PRODUCTS.map(p => [p.id, p.mockMicros])), active: !!readCache()?.active } },
    async buy() { return true },
    async restore() { return !!readCache()?.active },
    manageUrl: null,
  }
}

/** The App Store / Google Play through capacitor-plugin-cdv-purchase (a device only). */
export function storeProvider(platform) {
  let store = null, PLATFORM = null, onChange = () => {}
  const owned = () => PRODUCTS.some(p => store?.get(p.id, PLATFORM)?.owned)
  return {
    kind: 'store',
    async init(changed) {
      onChange = changed
      const cdv = await import('capacitor-plugin-cdv-purchase')
      const { ProductType, Platform } = cdv
      store = cdv.store
      PLATFORM = platform === 'ios' ? Platform.APPLE_APPSTORE : Platform.GOOGLE_PLAY
      store.register(PRODUCTS.map(p => ({ id: p.id, type: ProductType.PAID_SUBSCRIPTION, platform: PLATFORM, group: 'idman_pro' })))
      // No receipt server yet: a purchase the store approves is taken as it comes and finished.
      store.when().approved(tx => tx.verify()).verified(r => r.finish()).finished(() => onChange(owned())).productUpdated(() => onChange(owned()))
      const errors = await Promise.race([store.initialize([PLATFORM]), new Promise(r => setTimeout(() => r(['timeout']), 8000))])
      if (errors?.length) console.warn('İdman Pro: store', errors)
      const prices = {}, micros = {}
      for (const p of PRODUCTS) {
        const pr = store.get(p.id, PLATFORM)
        const ph = pr?.offers?.flatMap(o => o.pricingPhases || []).find(x => x.priceMicros > 0)
        if (ph) { prices[p.id] = ph.price; micros[p.id] = ph.priceMicros }
      }
      return { prices, micros, active: owned() }
    },
    async buy(id) {
      const offer = store?.get(id, PLATFORM)?.getOffer()
      if (!offer) return false
      const err = await offer.order()
      if (err) { console.warn('İdman Pro: purchase', err.message); return false }
      return true
    },
    async restore() { await store?.restorePurchases(); return owned() },
    manageUrl: platform === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions',
  }
}

/** Starts the store once, at launch (main.jsx). Never throws and never blocks the app. */
export async function startPro({ platform = null, make } = {}) {
  if (!gating) { usePro.setState({ kind: 'none', active: true }); return }
  provider = make ? make() : platform ? storeProvider(platform) : PRO_MOCK ? mockProvider() : null
  if (!provider) { usePro.setState({ kind: 'none' }); return }
  try {
    const r = await provider.init(active => setActive(active))
    usePro.setState({ kind: provider.kind, prices: r.prices || {}, micros: r.micros || {} })
    setActive(!!r.active)
  } catch (e) {
    console.warn('İdman Pro: store unavailable', e)
    usePro.setState({ kind: provider.kind, prices: {} })
  }
}

/** Buys a plan; resolves true once Pro is on. */
export async function buyPro(id) {
  if (!provider) return false
  usePro.setState({ busy: true })
  try {
    const ok = await provider.buy(id)
    if (ok && provider.kind === 'mock') setActive(true)
    return ok && (provider.kind === 'mock' || isPro())
  } finally { usePro.setState({ busy: false }) }
}
export async function restorePro() {
  if (!provider) return false
  usePro.setState({ busy: true })
  try { const on = await provider.restore(); setActive(!!on); return !!on } finally { usePro.setState({ busy: false }) }
}
export const manageUrl = () => provider?.manageUrl || null

// —— the gate ——
let openPaywall = () => {}
/** Set by components/Paywall.jsx: how to show the paywall for a feature. */
export function setPaywallOpener(fn) { openPaywall = fn }
/** True when the feature may be used now; otherwise shows the paywall and returns false. */
export function requirePro(feature) {
  if (isPro()) return true
  openPaywall(feature)
  return false
}
/** For tests: start over, with the gate on or off. */
export function _resetPro({ gate = PRO_GATING, active = false } = {}) {
  gating = gate; provider = null; openPaywall = () => {}
  try { globalThis.localStorage?.removeItem(CACHE) } catch { /* none */ }
  usePro.setState({ active: !gate || active, kind: null, prices: {}, busy: false })
}
