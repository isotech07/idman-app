# İdman Pro: abonelik kurulumu

İdman ücretsiz bir uygulamadır. **İdman Pro** aboneliği şunları açar.

**1.0 sürümünde Pro = gelişmiş istatistikler + temalar ve ikonlar** (`PRO_FEATURES`). Koç ve bulut senkron İdman'ın sunucusu kurulunca eklenecek; o zamana kadar koç modülü İdman derlemelerinde yok (`lib/modules.js` BUILD_OFF) ve "Sunucuma bağlan" gizli. Mağaza ekranı yalnızca çalışan özellikleri satar.

| Özellik | Uygulamada nerede | Kod |
| --- | --- | --- |
| Gelişmiş istatistikler | İstatistikler: Yapısal denge, Güç seviyeleri, Efor, Performans raporu, Ayın ve Yılın özeti | `views/Stats.jsx`, `App.jsx` (`/structural-balance`) |
| Yapay zekâ koçu | Plan → Koç | `views/Plan.jsx`, `App.jsx` (`/coach`) |
| Bulut yedekleme ve senkron | İlk açılış ve Ayarlar → "Sunucuma bağlan" | `views/MobileOnboarding.jsx`, `views/Settings.jsx` |
| Temalar ve ikonlar | Ayarlar → Görünüm: İdman sarısı dışındaki vurgu renkleri, kendi rengin, alternatif uygulama ikonları | `views/Settings.jsx` (`AccentSwatches`), `components/AppIconRow.jsx` |

Antrenman kaydı, planlar ve bütün hareket animasyonları herkese ücretsizdir.

## Kod

- `frontend/src/lib/pro.js`: durum (`usePro`), kapı (`requirePro(özellik)`), mağaza (`capacitor-plugin-cdv-purchase`: StoreKit 2 ve Play Billing), sahte mağaza, son yanıtın önbelleği (çevrimdışı açılış).
- `frontend/src/components/Paywall.jsx`: satın alma ekranı, `ProBadge`, `ProLock` (kilitli kart), `ProRoute` (kilitli sayfa), `gated()` ve Ayarlar'daki Pro satırı.
- `frontend/src/lib/idman-i18n.js`: Pro metinleri (Türkçe ve İngilizce); openGym'in 26 dillik paketlerine dokunmaz.
- Bayraklar: `VITE_IDMAN_PRO=1` kapıyı açar (`.env.production`, `.env.development`); `VITE_PRO_MOCK=1` geliştirmede sahte mağazayı kullanır (demo da öyle). Testlerde bayrak yoktur: openGym'in testleri her şeyi açık görür. Pro'nun kendi testleri: `src/lib/pro.test.jsx`.
- Web sürümünde satın alma yoktur; satın alma ekranı telefon uygulamasına yönlendirir.

## Ürünler

Tek abonelik grubu (**İdman Pro**), iki plan:

| Ürün kimliği | Süre | Türkiye fiyatı | Tanıtım teklifi |
| --- | --- | --- | --- |
| `idman_pro_monthly` | 1 ay | 99,99 ₺ | 7 gün ücretsiz |
| `idman_pro_yearly` | 1 yıl | 699,99 ₺ | 7 gün ücretsiz |

Uygulama fiyatı ve indirim oranını (yıllıkta %42) mağazanın gönderdiği fiyatlardan hesaplar; mağazada fiyat değişirse uygulamada da değişir.

### App Store Connect

1. Uygulamanın sayfası → **Abonelikler** → abonelik grubu: **İdman Pro**.
2. İki abonelik: kimlikler yukarıdaki gibi, süreler 1 ay ve 1 yıl. Fiyat: Türkiye için 99,99 ₺ ve 699,99 ₺; diğer ülkeler Apple'ın eşdeğer fiyatları.
3. Her birine **Tanıtım teklifi** → **Ücretsiz**, 1 hafta, yeni aboneler.
4. Yerelleştirme: Türkçe ve İngilizce görünen ad ve açıklama; inceleme için bir ekran görüntüsü (satın alma ekranı).
5. Uygulamanın gizlilik politikası ve kullanım koşulları adresleri (aşağıda).
6. Deneme: Xcode'da StoreKit yapılandırma dosyası ya da TestFlight ve sandbox hesabı.

### Google Play Console

1. **Para kazanma → Abonelikler** → iki abonelik: `idman_pro_monthly`, `idman_pro_yearly`.
2. Her birinde bir **temel plan** (otomatik yenilenen; 1 ay / 1 yıl), Türkiye fiyatı 99,99 ₺ / 699,99 ₺.
3. Her temel plana bir **teklif**: ücretsiz deneme, 7 gün, uygunluk "Yeni müşteri".
4. Lisans testçileri: Ayarlar → Lisans testi; dahili test kanalından yüklenen sürümle denenir.

## Yayından önce

- **Gizlilik ve koşullar sayfaları**: `https://idman.ismailozkan.dev/gizlilik` ve `/kosullar` (satın alma ekranı bunlara bağlantı veriyor; iki mağaza da istiyor).
- **Makbuz doğrulama**: şimdilik mağazanın cihazdaki yanıtı esas alınıyor (sunucu yok). Senkron sunucusu yayına girince makbuzlar orada doğrulanmalı (App Store Server API, Google Play Developer API) ve Pro durumu hesaba bağlanmalı.
- **Koç ve senkron sunucusu**: Pro'daki koç ve bulut senkronu İdman'ın kendi sunucusunu gerektirir (yayın aşaması). Koçun yapay zekâ maliyeti için kullanıcı başına aylık bir sınır konmalı.
- **Vergi**: mağaza gelirleri için bir mali müşavire danış (Türkiye'deki geliştiriciler için gelir vergisi istisnası ve banka hesabı koşulları gibi).
