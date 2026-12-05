#!/usr/bin/env bash
# İdman: yeni sürüm numarasını her yere yazar.
#   scripts/idman-surum.sh 1.1.0
# Değişenler:
#   frontend/android/app/build.gradle   versionName = 1.1.0, versionCode bir artar (Wear: +10000 kendiliğinden)
#   frontend/ios/App/App.xcodeproj      MARKETING_VERSION = 1.1.0, CURRENT_PROJECT_VERSION bir artar
#   frontend/src/lib/brand.ts           IDMAN_VERSION (Ayarlar ve Hakkında'da görünen)
#   Yenilikler notu                     yoksa taslak bir not eklenir (components/WhatsNew.jsx, lib/idman-i18n.js):
#                                       yayından önce gerçek notlarla değiştirilir.
# openGym'in kendi sürümü (package.json) değişmez: o, ana projeden alınan güncellemeyle gelir.
set -euo pipefail
NEW=${1:?yeni sürüm, ör. 1.1.0}
[[ "$NEW" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "sürüm MAJOR.MINOR.PATCH olmalı: $NEW" >&2; exit 1; }
ROOT=$(cd "$(dirname "$0")/.." && pwd); FE=$ROOT/frontend
GR=$FE/android/app/build.gradle; PB=$FE/ios/App/App.xcodeproj/project.pbxproj; BR=$FE/src/lib/brand.ts

OLD=$(sed -n "s/^export const IDMAN_VERSION = '\(.*\)'/\1/p" "$BR")
CODE=$(sed -n 's/.*versionCode \([0-9]*\).*/\1/p' "$GR" | head -1)
BUILD=$(sed -n 's/.*CURRENT_PROJECT_VERSION = \([0-9]*\);.*/\1/p' "$PB" | head -1)
python3 - "$OLD" "$NEW" <<'PY'
import sys
def key(v): return tuple(int(x) for x in v.split('.'))
old, new = sys.argv[1:]
if key(new) <= key(old): sys.exit(f"yeni sürüm ({new}) eskisinden ({old}) büyük olmalı")
PY

sed -i '' "s/versionCode $CODE\$/versionCode $((CODE + 1))/; s/versionName \"[^\"]*\"/versionName \"$NEW\"/" "$GR"
sed -i '' "s/MARKETING_VERSION = [^;]*;/MARKETING_VERSION = $NEW;/g; s/CURRENT_PROJECT_VERSION = $BUILD;/CURRENT_PROJECT_VERSION = $((BUILD + 1));/g" "$PB"
sed -i '' "s/^export const IDMAN_VERSION = '.*'/export const IDMAN_VERSION = '$NEW'/" "$BR"

# Yenilikler notu taslağı
python3 - "$FE" "$NEW" <<'PY'
import sys, re
fe, v = sys.argv[1:]
wn = fe + '/src/components/WhatsNew.jsx'; s = open(wn).read()
if f"'{v}':" not in s:
    s = s.replace("const IDMAN_NOTES = {\n", f"const IDMAN_NOTES = {{\n  '{v}': [['a', 'sparkles']],\n", 1); open(wn, 'w').write(s)
    i18 = fe + '/src/lib/idman-i18n.js'; t = open(i18).read()
    t = t.replace("  'about.dev':", f"  'new.{v}.a': {{ tr: 'Hata düzeltmeleri ve iyileştirmeler.', en: 'Fixes and improvements.' }},\n  'about.dev':", 1); open(i18, 'w').write(t)
    print(f"yenilikler: {v} için taslak not eklendi (lib/idman-i18n.js new.{v}.*) — yayından önce düzenle")
PY
echo "İdman $OLD → $NEW · Android kod $CODE → $((CODE + 1)) · iOS derleme $BUILD → $((BUILD + 1))"
