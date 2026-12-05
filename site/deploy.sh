#!/bin/sh
# İdman sitesini üretir ve yayınlar. İletişim adresi sayfalara yayın anında yazılır:
#   IDMAN_EPOSTA=destek@ornek.com sh site/deploy.sh          # üretir ve yayınlar
#   IDMAN_EPOSTA=destek@ornek.com sh site/deploy.sh --dry    # yalnızca site/dist üretir
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
[ -n "${IDMAN_EPOSTA:-}" ] || { echo "IDMAN_EPOSTA verilmedi: gizlilik ve destek sayfaları bir iletişim adresi ister." >&2; exit 1; }
rm -rf "$HERE/dist" && cp -R "$HERE/src" "$HERE/dist"
find "$HERE/dist" -name '*.html' -exec perl -pi -e 's/\{\{EPOSTA\}\}/$ENV{IDMAN_EPOSTA}/g' {} +
! grep -rl '{{EPOSTA}}' "$HERE/dist" || { echo "doldurulmamış yer tutucu kaldı" >&2; exit 1; }
[ "${1:-}" = "--dry" ] && { echo "site/dist hazır"; exit 0; }
WRANGLER=${WRANGLER:-$(command -v wrangler || echo "$HOME/ofis-tycoon/node_modules/.bin/wrangler")}
cd "$HERE" && "$WRANGLER" deploy
