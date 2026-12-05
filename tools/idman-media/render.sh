#!/bin/bash
# İdman hareket görsellerini üretir: her hareket için 360×360 döngülü MP4 ve WebP duruk resim.
#   sh tools/idman-media/render.sh            # exercises.js içindeki bütün hareketler
#   sh tools/idman-media/render.sh 0043 0025  # yalnızca bunlar
# Çıktı: frontend/public/idman-media/{clip,still}/<id>.{mp4,webp}; ardından frontend/src/lib/idman-media-ids.json
# klasördeki dosyalardan yeniden yazılır (uygulama yalnızca bu listedeki hareketlere görsel ister).
# Gerekenler: Lemo-Opuscar kütüphanesi (LIB, varsayılan ~/lemo-opuscar; tarayıcıyla kare çizimi için),
# Homebrew ffmpeg, Pillow (WebP). Gym visual dosyalarına hiç dokunmaz.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; FF=${FF:-/opt/homebrew/bin/ffmpeg}; PY=${PY:-$LIB/.venv/bin/python}
OUT=$ROOT/frontend/public/idman-media; TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT/clip" "$OUT/still"
# Hareketlerin listesi, süresi ve duruk resim anı pozların kendisinden (three.js için kütüphanenin node_modules'u).
META=$TMP/meta; mkdir -p "$META" && cp "$HERE"/*.js "$META"/ && ln -s "$LIB/node_modules" "$META/node_modules"
printf '%s\n' "import { EX } from './exercises.js'" "for (const [id, e] of Object.entries(EX)) console.log(id, e.dur || 2.4, e.still ?? .5)" > "$META/meta.mjs"
(cd "$META" && node meta.mjs) > "$TMP/meta.txt"
IDS=${*:-$(cut -d' ' -f1 "$TMP/meta.txt")}
export LEMO_ANGLE=${LEMO_ANGLE:-metal}
for id in $IDS; do
  dur=$(awk -v i="$id" '$1==i{print $2}' "$TMP/meta.txt"); still=$(awk -v i="$id" '$1==i{print $3}' "$TMP/meta.txt")
  [ -n "$dur" ] || { echo "bilinmeyen hareket $id" >&2; exit 1; }
  (cd "$LIB" && node core/render/video.mjs "$HERE" --fps 30 --workers 2 --size 720x720 --q "ex=$id" --out "$TMP/$id.mp4" >/dev/null)
  "$FF" -v error -y -i "$TMP/$id.mp4" -vf "scale=360:360:flags=lanczos,format=yuv420p" -an -c:v libx264 -preset slow -crf 24 -movflags +faststart "$OUT/clip/$id.mp4"
  "$FF" -v error -y -ss "$(python3 -c "print($dur*$still)")" -i "$TMP/$id.mp4" -frames:v 1 -vf "scale=360:360:flags=lanczos" "$TMP/$id.png"
  "$PY" -c "from PIL import Image; Image.open('$TMP/$id.png').convert('RGB').save('$OUT/still/$id.webp', 'WEBP', quality=82, method=6)"
  printf '%s  %s s  %s KB\n' "$id" "$dur" "$(( $(stat -f %z "$OUT/clip/$id.mp4") / 1024 ))"
done
# Uygulamanın listesi: hem klibi hem duruk resmi olan her hareket.
"$PY" - "$OUT" "$ROOT/frontend/src/lib/idman-media-ids.json" <<'PY'
import json, os, sys
out, dest = sys.argv[1:]
ids = sorted(f[:-4] for f in os.listdir(os.path.join(out, 'clip')) if f.endswith('.mp4') and os.path.exists(os.path.join(out, 'still', f[:-4] + '.webp')))
open(dest, 'w').write(json.dumps(ids, indent=0).replace('\n', '') + '\n')
print(len(ids), 'hareket ->', os.path.relpath(dest))
PY
