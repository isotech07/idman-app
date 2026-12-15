# İdman: openGym çatalı — yol haritası

İdman, Duarte Santos'un açık kaynak openGym projesinin (GNU AGPL v3.0) markalaştırılmış Türkçe çatalıdır.
Kaynak: https://github.com/isotech07/idman-app (dal: `idman`; eski adı isotech07/openGym, GitHub yönlendirir). Ana proje: `upstream` uzak deposu.

## Kurallar
- Kod AGPL-3.0 kalır; değiştirilmiş kaynak herkese açık yayımlanır. "openGym tabanlıdır" bildirimi korunur (`src/lib/brand.ts` UPSTREAM_CREDIT).
- Mağaza dağıtımı NOTICE.md'deki ek izinle (AGPL bölüm 7) mümkündür; kaynak AGPL ile açık kaldıkça.
- **Gym visual hareket görselleri ticari çatalda kullanılamaz** ve hiçbir yapay zekâ aracına verilemez (NOTICE.md). Yerlerine kendi 3D animasyonlarımız gelecek.
- Ana projeden güncelleme: `git fetch upstream && git merge upstream/main`. Bu yüzden değişiklikleri küçük ve yerel tutuyoruz.

## Aşamalar
1. **Kurulum** — tamam: çatal ana projeyle eşitlendi (v1.4.6), `npm install`, demo modunda yerel çalışma (`VITE_DEMO=1 npx vite`).
2. **Markalaşma** — başladı:
   - [x] Görünen ad çeviri katmanında: `t()`/`tn()` → `rebrand()` (`src/lib/brand.ts`); Türkçe ek uyumu (openGym'de → İdman'da). Test ortamında kapalı: ana projenin testleri değişmeden geçer.
   - [x] Logo: kendi işaretimiz (yuvarlak dambıl, #f2c14e), "İd" + "man" (`BrandLogo.jsx`, `card-draw.js`).
   - [x] Uygulama adı: web manifesti, `<title>`, Capacitor, Android `strings.xml`, iOS `Info.plist`.
   - [ ] Uygulama kimliği (`dev.ismailozkan.idman`): Android `applicationId`, iOS paket kimliği, widget/saat uzantıları (mağaza hesaplarıyla birlikte).
   - [x] Varsayılan vurgu rengi: İdman sarısı #f2c14e (açık temada dolgu #e3ab2f, yazı #8a5a00); durum yeşili sistem yeşili kaldı. Yazdırma ve paylaşım logoları, widget/saat varsayılanı.
   - [x] Ana ikon: 3D sarı dambıl, yeşil zemin (`frontend/resources/idman-icon/`: `render.mjs` → full/fg.png, `make.py` → web, iOS, Android ve açılış ekranları).
   - [x] Alternatif ikonlar: yuvarlak hatlı dambıl (`resources/icon.svg`, `scripts/app-icons.mjs` artık rx destekliyor); Yeşil → Sarı.
   - [x] Cadılar Bayramı ve Noel ikonları İdman'ın yuvarlak dambılıyla yeniden çizildi (Noel: İdman sarısı); `app-icons.mjs` çizimlerde de rx destekliyor.
   - [x] İlk açılış ekranındaki dil düğmesi sağ üst köşede, belirgin; dil listesinde Türkçe ilk sırada.
   - [x] Ayarlar → Hakkında: kendi kaynağımız (isotech07/idman-app) + openGym atfı; openGym'in bağış/puanlama satırları ve web'deki opengym.ch APK satırı kaldırıldı.
   - [x] Uygulama içi güncelleme denetimi kendi çatalımızın sürümlerine bakar (`frontend/.env.production`, VITE_UPDATE_REPO).
   - [x] Dil: sunucusuz telefonda hiç dil seçmemiş kopya telefonun diliyle açılır (Türkçe telefonda Türkçe; `default-lang.js`).
   - [x] "Sorun bildir" ve "Bu hareket için düzeltme öner" yayın derlemesinde kendi çatalımızın Issues'una gider (GitHub'da çatalda Issues açılmalı).
   - [x] Rutin paylaşım bağlantıları kendi sitemize gidiyor (`SITE` = idman.ismailozkan.dev/r; Android ve iOS bağlantı tanımları da bu alan adında). Uygulamanın bağlantıyı doğrudan açması için `/.well-known` dosyaları mağaza hesaplarını bekliyor (aşağıda).
3. **Görseller** — tamam:
   - `VITE_IDMAN_MEDIA=1` (`.env.production`, `.env.development`): `lib/idman-media.js` katalogu yüklenirken yeniden yazar; yalnızca `idman-media-ids.json`daki hareketler görsel taşır (`public/idman-media/{still,clip}/<id>.{webp,mp4}`), diğerleri hiç görsel istemez (dambıl kutucuğu).
   - Animasyon paketleri (Play/Apple) kapalı. `stage-media.mjs` İdman'da hiçbir şey kopyalamaz; `check-mobile-bundle.mjs` pakette `exercise-media/` bulursa başarısız olur.
   - Hakkında'daki Gym visual bildirimi şimdilik duruyor (depoda medya hâlâ var); web Docker imajı (`web/Dockerfile`) hâlâ `catalogue/media`yı kopyalar: İdman'ı Docker ile yayımlamıyoruz.
4. **Kendi 3D hareket animasyonlarımız** — 185 hareket tamam (5 Aralık: +103, `exercises-100.js`: rutin/merdiven hareketleri, kettlebell, bant, jimnastik, salonun yaygınları; süreler `render.sh` içinde pozlardan okunur) (ilk 30: başlangıç planları ve rutin kütüphanesinde en sık geçenler; 52 daha: kalan rutin hareketleri ve en yaygın salon hareketleri):
   - Kaynak: `tools/idman-media/` (`rig.js` maskot + iki kemikli IK + ekipman, `kit.js` ortak yardımcılar, `exercises.js` ilk 30, `exercises-50.js` sonraki 52, `main.js` sayfa; `?cam=x,y,z,uzaklık,az,el` ile yakın plan). Üretim: `bash tools/idman-media/render.sh [id ...]` (Lemo-Opuscar kütüphanesi, Homebrew ffmpeg, Pillow).
   - Çıktı: `frontend/public/idman-media/{clip,still}/<id>.{mp4,webp}` (360×360, beyaz zemin, döngü), liste `frontend/src/lib/idman-media-ids.json` betikle yeniden yazılır. 82 hareket ≈ 3 MB, üretim ≈ 3 dakika.
   - `idman-media.test.js`: listedeki her hareketin iki dosyası da var ve katalogda.
   - Maskot: iri gözler ve parıltı, kulaklar, yanaklar, eldiven biçimli eller; kamera 45°.
   - Sıradaki: daha çok hareket (aynı yöntemle), kadın figür seçeneği (isteğe bağlı).
   - **Gerçekçi insan sürümü (14 Aralık 2026, kullanıcı isteği: "maskot çok basit")**: aynı pozlar Blender'da gerçekçi bir sporcuyla çizilir. `export-poses.mjs` her karenin eklemlerini ve ekipmanını JSON'a döker; `blender/build_human.py` MPFB (Blender eklentisi, GPL) ile MakeHuman sistem varlıklarından (hepsi CC0: deri, saç, göz, `male_casualsuit06` tişört + kottan kesilen şort, `shoes05`) insanı kurar; `blender/prep_scene.py` kıyafet renkleri (İdman sarısı tişört, koyu şort; MakeHuman logolu renk dokusu kullanılmaz), stüdyo ışığı, gölge yakalayıcı zemin; `blender/render_ex.py` eklemleri `game_engine` iskeletine aktarır (katı gövde, kol/bacak IK, tutamağa göre el dönüşü ve kavrama; insanın kolu maskotunkinden kısa olduğu için asılı hareketlerde gövde, eller bara yetişecek kadar yukarı alınır). Üretim: `bash tools/idman-media/render-real.sh [id ...]` (Cycles + Metal, 540 px / 32 örnek, 360 px'e küçültülür; simetrik döngüde aynı poz bir kez çizilir). Kurulum ve indirilen varlıklar depo dışında `~/idman-3d` (betiğin başındaki notlar). Maskot sürümü `render.sh` ile hâlâ üretilebilir.
5. **Gelir** — ücretsiz uygulama + **İdman Pro** aboneliği (99,99 ₺/ay, 699,99 ₺/yıl, 7 gün deneme). Pro: gelişmiş istatistik, yapay zekâ koçu, bulut senkron, temalar ve ikonlar. Kod ve mağaza kurulumu: [IDMAN_PRO.md](IDMAN_PRO.md).
   - [x] Kapı, satın alma ekranı, sahte mağaza, StoreKit 2 / Play Billing (`capacitor-plugin-cdv-purchase`), testler.
   - [ ] Mağazalarda ürünler, gizlilik ve koşullar sayfaları, makbuz doğrulama (sunucuyla), koç ve senkron sunucusu.
6. **Yayın** — web (Cloudflare), Android, iOS; mağaza metinleri ve görselleri.

## Bilinen
- Ana projenin kendi kodunda `src/views/settings-pages.test.jsx` içinde 5 test bu makinede (Node 26) başarısız; değişikliklerimizden bağımsız.
- Paylaşım kartlarındaki site adresi `idman.ismailozkan.dev` (henüz yayında değil; 6. aşamada).

## openGym adı uygulamada görünmez (5 Aralık 2026)
- Ekran metinleri: `lib/brand.ts` brandText (kesmeli ve bitişik ekler, yerel "Belgeler/…" klasör yolları, küçük harfli ad, opengym.ch → idman.ismailozkan.dev). Tarama: bütün sayfalar TR/EN, 26 dil paketi.
- Telefon projeleri: `python3 tools/idman-brand/rebrand-native.py` (ana projeden güncelleme alındıktan sonra yeniden çalıştırılır): iOS paket kimlikleri `dev.ismailozkan.idman` (uzantılar, saat, App Group), Android applicationId `dev.ismailozkan.idman`, uygulama bağlantıları `idman.ismailozkan.dev`, izin metinleri, widget/Kısayol/bildirim metinleri, galeri klasörü, yazdırma adı. Ses komutu tablosu: `node frontend/ios/ci/voice-strings.mjs`.
- Dosya ve klasör adları: yedekler `idman-backup-…json`, klasör `Belgeler/İdman` (eski adlı yedekler ve bağlantılar yine okunur).
- Hakkında: İdman v1.0.0 · Geliştirici: İsmail ÖZKAN; lisans sayfası temel yazılımın hak sahibini adıyla anar (AGPL §5(d)), proje adını anmaz. Yenilikler: İdman'ın kendi notları.
- Rehber bağlantıları: `https://idman.ismailozkan.dev/yardim/…` (sayfalar sitede hazırlanacak).
- GitHub deposu `isotech07/idman-app` olarak yeniden adlandırıldı (5 Aralık 2026); `brand.ts` SOURCE_URL ve `VITE_UPDATE_REPO` güncel.

## Site: idman.ismailozkan.dev (`site/`)
- Sayfalar (`site/src`): tanıtım, gizlilik (TR/EN, KVKK), kullanım koşulları (abonelik koşullarıyla), destek (SSS), yardım (uygulamanın rehber bağlantıları `/yardim/#/docs/<AD>.md` ilgili bölüme açılır), `/r` ve `/nfc` (paylaşım ve NFC bağlantıları uygulama yokken buraya düşer), 404.
- **Yayında (5 Aralık 2026):** https://idman.ismailozkan.dev, iletişim isotechbilisim@gmail.com. Güncelleme: `IDMAN_EPOSTA=isotechbilisim@gmail.com sh site/deploy.sh`.
- Yayın: `IDMAN_EPOSTA=adres sh site/deploy.sh` (Cloudflare Workers static assets, `site/wrangler.jsonc`, özel alan adı). Adres verilmeden yayınlanmaz.
- Sonra: `/.well-known/assetlinks.json` (Play imza parmak izi) ve `apple-app-site-association` (Apple Team ID) — uygulama bağlantıları için; mağaza hesapları açılınca.

## Telefon derlemeleri (5 Aralık 2026, doğrulandı)
- Android: `cd frontend/android && JAVA_HOME=<JDK 21> ./gradlew :app:assemblePlayDebug` (Gradle 8.14 JDK 25 ile çalışmaz; ~/.gradle/jdks altındaki Temurin 21 kullanıldı). Öykünücüde açıldı: kimlik dev.ismailozkan.idman(.test), ad İdman. Wear OS modülü de derleniyor.
- iOS: CocoaPods (brew) + `npx cap sync ios`; `xcodebuild -workspace App.xcworkspace -scheme App -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build` başarılı (dev.ismailozkan.idman, İdman, 1.0.0). Simülatörde çalışmaz: ML Kit barkod kütüphanesi Apple işlemcili simülatör için derlenmiyor (yalnızca x86_64); gerçek cihaz / TestFlight ile denenecek.
- Mağaza sürümü: Android versionName 1.0.0 / versionCode 1, iOS MARKETING_VERSION 1.0.0 / build 1.

## Türkçe içerik (5 Aralık 2026)
- Animasyonlu 185 hareketin kısa açıklaması Türkçe: `tools/idman-i18n/desc-tr.json` → `catalogue/i18n/tr.json` (`description`) → `node scripts/catalogue/build.mjs` → `frontend/src/exercise-desc/tr.js`. Yeni animasyon eklenince açıklaması da buraya yazılır.
- Başlangıç planlarının rutinleri Türkçe telefonda Türkçe adla oluşur (`lib/starter.js` starterName, TR_NAMES; test `starter.idman.test.js`).

## Android yayın paketi (5 Aralık 2026)
- `scripts/android/idman-release.sh [çıktı]` → `~/idman-releases/idman-<sürüm>-<kod>.aab` (telefon, Play) ve `idman-wear-…aab` (Wear OS), ikisi de imzalı ve doğrulanmış (~1 dk).
- Yükleme anahtarı **depo dışında**: `~/idman-keys/` (`idman-upload.jks`, `store-password.txt`, `alias.txt` = idman-upload). RSA 4096, 10000 gün. SHA-256: `A0:6B:8C:81:DC:18:11:05:BA:5B:AE:81:86:16:2C:7C:09:32:17:21:89:2B:D1:CD:E6:EF:E0:F2:D2:CD:18:ED`.
- Play Console'da **Play App Signing** açık olmalı (Google uygulamayı kendi anahtarıyla imzalar; bu anahtar yükleme anahtarıdır). `assetlinks.json` için Play Console → Uygulama bütünlüğü'ndeki **uygulama imzalama** parmak izi kullanılır.
- Her yeni sürümde `android/app/build.gradle` versionCode bir artırılır (Wear: +10000 kendiliğinden).
