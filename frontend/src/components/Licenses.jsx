// İdman: Settings → About → Open-source licences. The notices AGPL §5(d) asks an interactive
// program to offer: the copyright, that there is no warranty, that it may be shared under the
// licence, and where the licence and the source are (İdman is openGym, changed; GNU AGPL v3).
import { useUI } from '../store/useUI.js'
import { ti } from '../lib/idman-i18n.js'
import { DEVELOPER, SOURCE_URL } from '../lib/brand.ts'
import { Section, Row } from './ui.jsx'
import '../idman.css'

export const AGPL_URL = 'https://www.gnu.org/licenses/agpl-3.0.html'
export const UPSTREAM_URL = 'https://github.com/DuarteSantos8/openGym'

export function openLicenses() {
  return useUI.getState().openSheet(() => <LicensesSheet />)
}

export function LicensesSheet() {
  const go = url => () => window.open(url, '_blank', 'noopener')
  return <div className="licenses" data-licenses>
    <h3>{ti('lic.title')}</h3>
    <p>{ti('lic.base')}</p>
    <p>{ti('lic.copy', DEVELOPER)}</p>
    <p className="dim small">{ti('lic.warranty')}</p>
    <Section>
      <Row icon="note" iconTint="var(--grey)" title={ti('lic.text')} accessory="chevron" onClick={go(AGPL_URL)} />
      <Row icon="link" iconTint="var(--grey)" title={ti('lic.source')} accessory="chevron" onClick={go(SOURCE_URL)} />
      <Row icon="link" iconTint="var(--grey)" title={ti('lic.upstream')} accessory="chevron" onClick={go(UPSTREAM_URL)} />
    </Section>
  </div>
}
