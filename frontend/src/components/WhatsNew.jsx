// The "New in x.y.z" sheet (lib/whats-new.js): once after an update, from Home, and again any
// time from Settings → About.
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { notesFor, latestNoted, takeWhatsNew, takeUpdateNudge } from '../lib/whats-new.js'
import { MOBILE } from '../lib/mobile.js'
import { DEMO } from '../lib/demo.js'
import Icon from './Icon.jsx'
import { Button } from './ui.jsx'
import { BRAND_ON, IDMAN_VERSION } from '../lib/brand.ts'
import { ti } from '../lib/idman-i18n.js'

// İdman: its own release notes, by İdman's version; openGym's are never shown.
const IDMAN_NOTES = {
  '1.0.0': [['a', 'flame'], ['b', 'figureStrength'], ['c', 'calendar'], ['d', 'crown']],
}
const SEEN = 'idman_whats_new_seen'
function openIdmanNotes(version = IDMAN_VERSION) {
  const notes = IDMAN_NOTES[version]
  if (!notes) return false
  const rows = notes.map(([k, icon]) => ({ icon, text: ti(`new.${version}.${k}`) }))
  useUI.getState().openSheet(close => <WhatsNewSheet version={version} rows={rows} close={close} idman />)
  return true
}

function WhatsNewSheet({ version, rows, close, idman = false }) {
  return <>
    <h3 style={{ marginBottom: 10 }}>{idman ? ti('new.title', version) : t('New in {0}', version)}</h3>
    <div className="list menu-list">
      {rows.map((r, i) => <div key={i} className="item menu-item" style={{ cursor: 'default' }}>
        <span className="lrow-i"><Icon name={r.icon} /></span>
        <div className="grow"><div className="tt" style={{ whiteSpace: 'normal' }}>{r.text}</div></div>
      </div>)}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', marginTop: 14 }}>
      <Button variant="primary" onClick={close}>{idman ? ti('new.ok') : t('Nice!')}</Button>
    </div>
  </>
}

/** Opens the sheet for `version` (by default this one, or the last that had notes). */
export function openWhatsNew(version = latestNoted(__APP_VERSION__)) {
  if (BRAND_ON) return openIdmanNotes()
  const rows = notesFor(version)
  if (!rows) return false
  const v = String(version).replace(/^v/, '').split('+')[0]
  useUI.getState().openSheet(close => <WhatsNewSheet version={v} rows={rows} close={close} />)
  return true
}

let looked = false
/**
 * Home's one look per app start: What's new after an update, else, on the APK that installs its
 * own updates, a word that a newer version is out. Never in the demo or during a workout.
 */
export async function lookOnStart(S, goAbout) {
  if (looked || DEMO) return
  looked = true
  if (S?.active) return
  // İdman: its notes once after an update of İdman (not on a first install); never openGym's.
  if (BRAND_ON) {
    try {
      const seen = localStorage.getItem(SEEN)
      localStorage.setItem(SEEN, IDMAN_VERSION)
      if (seen && seen !== IDMAN_VERSION) openIdmanNotes()
    } catch { /* private mode */ }
    return
  }
  if (takeWhatsNew(S, __APP_VERSION__)) { openWhatsNew(); return }
  if (!MOBILE) return
  try {
    const { getChannel } = await import('../lib/channel.js')
    if (await getChannel() !== 'sideload') return
    const { checkForUpdate } = await import('../lib/update.js')
    const info = await checkForUpdate()
    if (!info?.hasUpdate || !takeUpdateNudge(info.latestVersion, __APP_VERSION__)) return
    useUI.getState().toast(t('openGym {0} is out', info.latestVersion), { action: t('Update'), onAction: goAbout, ms: 8000 })
  } catch { /* offline: next start */ }
}
export const _resetLookForTests = () => { looked = false }
