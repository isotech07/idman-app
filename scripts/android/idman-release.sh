#!/usr/bin/env bash
# İdman: Google Play'e yüklenecek imzalı paketleri üretir.
#   idman-<sürüm>-<kod>.aab        telefon uygulaması (Play flavor)
#   idman-wear-<sürüm>-<kod>.aab   Wear OS saat uygulaması (aynı kayıt, Wear OS form faktörü)
#
# Kullanım: scripts/android/idman-release.sh [çıktı klasörü]
#   KEYS     anahtar klasörü (varsayılan ~/idman-keys): idman-upload.jks, store-password.txt, alias.txt
#   JAVA_HOME  JDK 17–21 (Gradle 8.14 JDK 25 ile çalışmaz); yoksa ~/.gradle/jdks altındaki 21 aranır
#   ANDROID_HOME  Android SDK (varsayılan ~/Library/Android/sdk)
# Anahtar "yükleme anahtarı"dır (upload key): Play App Signing açıkken Google uygulamayı kendi anahtarıyla
# imzalar; bu anahtar kaybolursa Play Console'dan yenisi istenebilir, ama yedeği şarttır.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
OUT=${1:-$HOME/idman-releases}
KEYS=${KEYS:-$HOME/idman-keys}
KS=$KEYS/idman-upload.jks; PASS=$KEYS/store-password.txt; ALIAS=$(cat "$KEYS/alias.txt")
[ -f "$KS" ] && [ -f "$PASS" ] || { echo "anahtar bulunamadı: $KEYS" >&2; exit 1; }
export ANDROID_HOME=${ANDROID_HOME:-$HOME/Library/Android/sdk}
if [ -z "${JAVA_HOME:-}" ] || "$JAVA_HOME/bin/java" -version 2>&1 | grep -q '"25'; then
  JAVA_HOME=$(dirname "$(dirname "$(find "$HOME/.gradle/jdks" -path '*21*/bin/java' -type f | head -1)")")
fi
export JAVA_HOME
JS="$JAVA_HOME/bin/jarsigner"
mkdir -p "$OUT"

cd "$ROOT/frontend"
VER=$(sed -n 's/.*versionName "\(.*\)"/\1/p' android/app/build.gradle)
CODE=$(sed -n 's/.*versionCode \([0-9]*\).*/\1/p' android/app/build.gradle | head -1)
echo "İdman $VER ($CODE)"

# Telefon uygulamasının web kısmı: İdman derlemesi (kendi görsellerimiz, Gym visual yok), cap sync, paket denetimi
npm run build:mobile

cd android
./gradlew --no-daemon -q :app:bundlePlayRelease :wear:bundleRelease

sign() {  # $1 imzasız aab, $2 hedef
  cp "$1" "$2"
  "$JS" -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$KS" -storepass:file "$PASS" "$2" "$ALIAS" >/dev/null
  "$JS" -verify "$2" | grep -q "jar verified" || { echo "imza doğrulanamadı: $2" >&2; exit 1; }
  echo "imzalı: $2 ($(du -h "$2" | cut -f1))"
}
sign app/build/outputs/bundle/playRelease/app-play-release.aab "$OUT/idman-$VER-$CODE.aab"
sign wear/build/outputs/bundle/release/wear-release.aab "$OUT/idman-wear-$VER-$CODE.aab"
