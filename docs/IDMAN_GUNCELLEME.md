# İdman — güncelleme kontrol listesi

İki tür güncelleme var: **kendi değişikliklerimiz** ve **openGym'den gelen yenilikler**. İkisi de aynı şekilde yayımlanır.
Bütün iş `idman` dalında yapılır (`git branch --show-current` → `idman`; GitHub Desktop'ta da **Current Branch: idman**).

## A. Kendi değişikliklerimiz
1. Değişikliği yap; deneme: `cd frontend && VITE_DEMO=1 npx vite --port 5181 --host 127.0.0.1` → http://127.0.0.1:5181
2. Denetim:
   - `cd frontend && npx vitest run` — bilinen 5 hata (settings-pages) dışında hata olmamalı
   - `npm run typecheck`, `node scripts/check-source-strings.mjs --strict`
   - `node --experimental-strip-types tools/idman-brand/scan.mjs [http://127.0.0.1:5181]` — openGym adı görünmemeli
3. Yeni hareket animasyonu eklendiyse: pozu `tools/idman-media/exercises*.js`'e yaz, `bash tools/idman-media/render.sh <id …>`, Türkçe açıklamasını `tools/idman-i18n/desc-tr.json`'a ekle, `catalogue/i18n/tr.json`'a taşı ve `node scripts/catalogue/build.mjs`.
4. Commit (`idman` dalı).

## B. openGym'den yenilikleri almak (birkaç ayda bir)
1. `scripts/idman-upstream.sh` (belirli sürüm için `REF=v1.5.0 scripts/idman-upstream.sh`)
   - openGym'i birleştirir; çakışma olursa durur → çakışan dosyaları düzelt, `git commit`, betiği yeniden çalıştır.
   - Uyarlar: ad (`rebrand-native.py`), iOS metin tabloları, katalog, ikonlar.
   - Denetler: testler, tip, metinler, ad taraması.
2. Betiğin sonunda listelenen yeni ekranlara bak: openGym'in sunucusuna, mağaza uygulamalarına (Garmin, Zepp, openNutrition) ya da Gym visual'a bağlı yeni bir şey gelmişse İdman'da gizle (`BRAND_ON` ile; örnekler: `views/settings-pages.js` pageVisible, `lib/integrations.js` directory, `lib/modules.js` BUILD_OFF).
3. Ekran taraması: geliştirme sunucusu açıkken `node --experimental-strip-types tools/idman-brand/scan.mjs http://127.0.0.1:5181`
4. Telefon derlemesi denemesi (aşağıdaki C.3 ve C.4, yüklemeden).
5. Commit: "İdman: openGym <sürüm> uyarlaması".

## C. Yeni sürüm yayımlamak
1. **Sürüm numarası:** `scripts/idman-surum.sh 1.1.0`
   - Android versionName ve versionCode (+1), iOS MARKETING_VERSION ve derleme (+1), uygulamadaki İdman sürümü.
   - Yenilikler notu taslağı ekler: `frontend/src/lib/idman-i18n.js` içindeki `new.1.1.0.*` metinlerini gerçek notlarla değiştir (madde eklemek için `components/WhatsNew.jsx` IDMAN_NOTES).
2. Commit: "İdman 1.1.0".
3. **Android:** `scripts/android/idman-release.sh` → `~/idman-releases/idman-<sürüm>-<kod>.aab` ve `idman-wear-…aab` (imzalı).
   - Play Console → Üretim (ya da önce Dahili test) → Yeni sürüm oluştur → `.aab`'yi yükle → "Bu sürümdeki yenilikler"e Türkçe notları yapıştır → İncelemeye gönder.
   - Wear OS: aynı uygulamada Wear OS kanalına `idman-wear-…aab`.
4. **iOS:** `TEAM_ID=<takım kimliği> scripts/ios/idman-archive.sh`
   - Paketler ve App Store Connect'e yükler. Birkaç dakika sonra TestFlight'ta görünür; telefonda TestFlight ile dene.
   - App Store Connect → yeni sürüm (1.1.0) → derlemeyi seç → "Bu sürümdeki yenilikler" → İncelemeye gönder (genelde 1–2 gün).
   - İlk kez: Xcode → Settings → Accounts'ta Apple Developer hesabıyla giriş.
5. **Site** değiştiyse: `IDMAN_EPOSTA=isotechbilisim@gmail.com sh site/deploy.sh`
6. **GitHub:** GitHub Desktop → Push origin.

## Bilmen gerekenler
- **Android imza anahtarı:** `~/idman-keys/` (depo dışında). Her sürüm aynı anahtarla imzalanır; iki ayrı yerde yedekli olmalı.
- **Sürüm kodu** her yüklemede artmalı; mağazalar aynı kodu iki kez kabul etmez (`idman-surum.sh` bunu yapar).
- **Pro aboneleri ve kullanıcı verileri** güncellemeden etkilenmez.
- **Araçlar:** Android için JDK 21 (`~/.gradle/jdks`; `idman-release.sh` kendisi bulur), iOS için Xcode ve CocoaPods (Homebrew).
