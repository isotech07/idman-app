#!/usr/bin/env bash
# İdman: openGym'in (upstream) yeniliklerini idman dalına alır ve İdman'a uyarlar.
#   scripts/idman-upstream.sh            upstream/main'i birleştir, uyarla, denetle
#   REF=v1.5.0 scripts/idman-upstream.sh belirli bir openGym sürümünü al
# Birleştirmede çakışma olursa durur: çakışan dosyalar düzeltilip `git commit` yapılır, sonra betik yeniden
# çalıştırılır (birleştirme bitmişse yalnızca uyarlama ve denetim adımlarını yapar).
# Commit atmaz: uyarlamanın değişiklikleri incelenip "İdman: openGym <sürüm> uyarlaması" olarak commit'lenir.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); cd "$ROOT"
[ "$(git branch --show-current)" = idman ] || { echo "idman dalında değilsin (git switch idman)" >&2; exit 1; }
REF=${REF:-upstream/main}
git remote get-url upstream >/dev/null 2>&1 || git remote add upstream https://github.com/DuarteSantos8/openGym.git
git fetch -q upstream --tags

if ! git merge-base --is-ancestor "$REF" HEAD; then
  [ -z "$(git status --porcelain)" ] || { echo "çalışma alanı temiz değil; önce commit'le" >&2; exit 1; }
  echo "== birleştiriliyor: $REF"
  git merge --no-ff -m "openGym $REF birleştirildi (İdman)" "$REF" || { echo; echo "ÇAKIŞMA: çakışan dosyaları düzelt, 'git commit' yap ve betiği yeniden çalıştır." >&2; git diff --name-only --diff-filter=U >&2; exit 1; }
else
  echo "== $REF zaten birleştirilmiş; uyarlama ve denetim"
fi

echo "== İdman uyarlaması"
python3 tools/idman-brand/rebrand-native.py | tail -1
(cd frontend && for g in ios/ci/voice-strings.mjs ios/ci/widget-strings.mjs ios/ci/watch-strings.mjs; do node "$g" | tail -1; done)
node scripts/catalogue/build.mjs | tail -1
(cd frontend && node scripts/app-icons.mjs | tail -1)

echo "== denetim"
(cd frontend && npx vitest run 2>&1 | grep -E "Tests |^ FAIL" | sort -u) || true   # openGym'in bilinen 5 bozuk testi (settings-pages) beklenir
(cd frontend && npm run -s typecheck && echo "tip denetimi temiz")
(cd frontend && node scripts/check-source-strings.mjs --strict | tail -1)
node --experimental-strip-types tools/idman-brand/scan.mjs 2>/dev/null || true
echo
echo "== openGym'de yeni gelen ve gözden geçirilmesi gerekenler (İdman'da gizlenmeli mi?):"
git diff --stat "HEAD^1" HEAD -- frontend/src/views frontend/src/components 2>/dev/null | tail -15 || true
git status --short | head -20
