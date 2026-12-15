// İdman's own strings (Pro, the paywall): Turkish and English, kept out of openGym's 26 locale
// packs so upstream merges stay free of conflicts. Any language but Turkish reads the English.
import { getLang } from './i18n-core.js'

const S = {
  'pro.title': { tr: 'İdman Pro', en: 'İdman Pro' },
  'pro.lead': { tr: 'Antrenmanının tamamını gör, uygulamayı kendine göre renklendir.', en: 'See all of your training, and make the app your own.' },
  'pro.f.stats': { tr: 'Gelişmiş istatistikler', en: 'Advanced stats' },
  'pro.f.stats.d': { tr: 'Yapısal denge, güç seviyeleri, efor, performans raporu, ayın ve yılın özeti.', en: 'Structural balance, strength levels, effort, the performance report, your month and your year.' },
  'pro.f.coach': { tr: 'Yapay zekâ koçu', en: 'AI coach' },
  'pro.f.coach.d': { tr: 'Haftalık programını yazar, kayıtlarına bakıp önerir.', en: 'Writes your week and suggests changes from what you log.' },
  'pro.f.sync': { tr: 'Bulut yedekleme ve senkron', en: 'Cloud backup and sync' },
  'pro.f.sync.d': { tr: 'Verilerin telefonların arasında eşitlenir, kaybolmaz.', en: 'Your data stays in step across your phones and is never lost.' },
  'pro.f.looks': { tr: 'Temalar ve ikonlar', en: 'Colours and icons' },
  'pro.f.looks.d': { tr: 'Bütün vurgu renkleri, kendi rengin ve alternatif uygulama ikonları.', en: 'Every accent colour, your own colour and the alternative app icons.' },
  'pro.yearly': { tr: 'Yıllık', en: 'Yearly' },
  'pro.monthly': { tr: 'Aylık', en: 'Monthly' },
  'pro.perYear': { tr: '{0} / yıl', en: '{0} / year' },
  'pro.perMonth': { tr: '{0} / ay', en: '{0} / month' },
  'pro.save': { tr: '%{0} indirim', en: 'Save {0}%' },
  'pro.trial': { tr: '7 gün ücretsiz dene', en: 'Try 7 days free' },
  'pro.trial.then': { tr: '7 gün ücretsiz, sonra {0}', en: '7 days free, then {0}' },
  'pro.buy': { tr: 'Pro\'ya geç', en: 'Get Pro' },
  'pro.restore': { tr: 'Satın alımları geri yükle', en: 'Restore purchases' },
  'pro.restored': { tr: 'Pro aboneliğin geri yüklendi.', en: 'Your Pro subscription is back.' },
  'pro.nothing': { tr: 'Bu hesapta etkin bir Pro aboneliği bulunamadı.', en: 'No active Pro subscription on this account.' },
  'pro.thanks': { tr: 'Teşekkürler! İdman Pro açıldı.', en: 'Thank you! İdman Pro is on.' },
  'pro.failed': { tr: 'Satın alma tamamlanamadı.', en: 'The purchase did not go through.' },
  'pro.unavailable': { tr: 'Mağazaya şu an ulaşılamıyor. Biraz sonra yeniden dene.', en: 'The store cannot be reached right now. Try again in a moment.' },
  'pro.webOnly': { tr: 'İdman Pro, telefon uygulamasından alınır. Aldıktan sonra burada da açılır.', en: 'İdman Pro is bought in the phone app.' },
  'pro.legal': { tr: 'Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı fiyattan kendiliğinden yenilenir. Ücret, onayladığında {0} hesabından alınır; deneme süresi içinde iptal edersen ücret alınmaz. Aboneliğini {0} hesap ayarlarından yönetebilir ya da iptal edebilirsin.', en: 'The subscription renews at the same price unless cancelled at least 24 hours before the period ends. Payment is charged to your {0} account at confirmation; cancel during the trial and nothing is charged. Manage or cancel it in your {0} account settings.' },
  'pro.terms': { tr: 'Kullanım koşulları', en: 'Terms of use' },
  'pro.privacy': { tr: 'Gizlilik', en: 'Privacy' },
  'pro.active': { tr: 'Pro etkin', en: 'Pro is on' },
  'pro.manage': { tr: 'Aboneliği yönet', en: 'Manage subscription' },
  'pro.row': { tr: 'İdman Pro', en: 'İdman Pro' },
  'pro.row.off': { tr: 'Gelişmiş istatistikler, renkler ve ikonlar', en: 'Advanced stats, colours and icons' },
  'pro.lock': { tr: 'Pro ile aç', en: 'Unlock with Pro' },
  'pro.lock.d': { tr: '{0} İdman Pro\'da.', en: '{0} is part of İdman Pro.' },
  'new.title': { tr: 'İdman {0} yenilikleri', en: 'New in İdman {0}' },
  'new.ok': { tr: 'Harika!', en: 'Nice!' },
  'new.1.0.0.a': { tr: 'Türkçe öncelikli, İdman\'a özel tasarım ve sarı tema.', en: 'Turkish first, with İdman\'s own design and yellow theme.' },
  'new.1.0.0.b': { tr: '185 hareket için gerçekçi 3D sporcu animasyonları.', en: 'Realistic 3D athlete animations for 185 exercises.' },
  'new.1.0.0.c': { tr: 'Plan, antrenman kaydı, dinlenme sayacı ve ilerleme takibi.', en: 'Plans, workout logging, the rest timer and progress tracking.' },
  'new.1.0.0.d': { tr: 'İdman Pro: gelişmiş istatistikler, bütün renkler ve alternatif ikonlar.', en: 'İdman Pro: advanced stats, every colour and the alternative icons.' },
  'onb.lead': { tr: 'Antrenmanların bu telefonda saklanır. Hesap gerekmez.', en: 'Your training stays on this phone. No account needed.' },
  'about.dev': { tr: 'Geliştirici: {0}', en: 'Developer: {0}' },
  'about.licenses': { tr: 'Açık kaynak lisansları', en: 'Open-source licences' },
  'lic.title': { tr: 'Açık kaynak lisansları', en: 'Open-source licences' },
  'lic.base': { tr: 'İdman, GNU Affero Genel Kamu Lisansı sürüm 3 (AGPL v3) ile lisanslanmış açık kaynak yazılımlar temel alınarak geliştirilmiştir ve aynı lisansla dağıtılır.', en: 'İdman is built on open-source software licensed under the GNU Affero General Public License version 3 (AGPL v3), and is distributed under the same licence.' },
  'lic.copy': { tr: 'Temel yazılım © Duarte Santos ve katkıda bulunanlar. İdman ve değişiklikleri © 2026 {0}.', en: 'Base software © Duarte Santos and contributors. İdman and its changes © 2026 {0}.' },
  'lic.warranty': { tr: 'Bu program HİÇBİR GARANTİ olmaksızın dağıtılır; ayrıntılar lisans metnindedir. Lisansın koşullarına uyarak programı kopyalayabilir, değiştirebilir ve dağıtabilirsin.', en: 'This program comes with ABSOLUTELY NO WARRANTY; see the licence for details. You may copy, change and share it under the terms of the licence.' },
  'lic.text': { tr: 'Lisans metni (AGPL v3)', en: 'Licence text (AGPL v3)' },
  'lic.source': { tr: 'İdman\'ın kaynak kodu', en: 'İdman source code' },
}

const lang = () => (String(getLang?.() || '').toLowerCase().startsWith('tr') ? 'tr' : 'en')

/** İdman's own string, in Turkish or English; {0}, {1} … are filled from args. */
export function ti(key, ...args) {
  const e = S[key]
  const s = e ? (e[lang()] ?? e.en) : key
  return s.replace(/\{(\d)\}/g, (_, i) => String(args[+i] ?? ''))
}
export const TI_KEYS = Object.keys(S)
