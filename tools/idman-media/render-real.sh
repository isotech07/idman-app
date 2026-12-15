#!/bin/bash
# İdman hareket görselleri, gerçekçi 3D insan sürümü (Blender + MPFB, MakeHuman CC0 varlıkları).
#   bash tools/idman-media/render-real.sh            # bütün hareketler
#   bash tools/idman-media/render-real.sh 0043 0025  # yalnızca bunlar
# Pozlar maskot sürümüyle aynı kaynaktan gelir (exercises*.js → export-poses.mjs); insan iskeletine
# blender/render_ex.py aktarır. Çıktı render.sh ile aynı: frontend/public/idman-media/{clip,still}/<id>.{mp4,webp}.
# Bir kerelik kurulum (WORK klasöründe; depoya girmez):
#   1. MPFB eklentisi: BLENDER_USER_RESOURCES=$WORK/blender-user blender -b --factory-startup --command extension install-file -r user_default -e mpfb.zip
#      (extensions.blender.org/add-ons/mpfb, GPL; ürettiği modeller bizim)
#   2. MakeHuman sistem varlıkları (CC0): makehuman_system_assets_cc0.zip → $WORK/assets
#   3. human0.blend (build_human.py) ve scene.blend (prep_scene.py): bu betik yoksa kendisi kurar.
# Gerekenler: Blender 5.x, Homebrew ffmpeg, Lemo-Opuscar node_modules (three) ve Pillow. Gym visual dosyalarına hiç dokunmaz.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
WORK=${WORK:-$HOME/idman-3d}; LIB=${LIB:-$HOME/lemo-opuscar}; FF=${FF:-/opt/homebrew/bin/ffmpeg}; PY=${PY:-$LIB/.venv/bin/python}
BL=${BLENDER:-blender}; SIZE=${SIZE:-540}; SAMPLES=${SAMPLES:-32}
export BLENDER_USER_RESOURCES=$WORK/blender-user
OUT=$ROOT/frontend/public/idman-media; POSES=$WORK/work/poses; FRAMES=$WORK/work/frames
mkdir -p "$OUT/clip" "$OUT/still" "$POSES" "$FRAMES"

# 1. insan ve sahne (bir kez)
if [ ! -f "$WORK/work/human0.blend" ]; then
  "$BL" -b --factory-startup --python "$HERE/blender/build_human.py" -- "$WORK/assets" "$WORK/work/human0.blend" > "$WORK/work/build.log" 2>&1
fi
if [ ! -f "$WORK/work/scene.blend" ]; then
  "$BL" -b "$WORK/work/human0.blend" --python "$HERE/blender/prep_scene.py" -- "$WORK/work/scene.blend" "$WORK/assets/clothes/male_casualsuit06" > "$WORK/work/prep.log" 2>&1
fi

# 2. pozlar
META=$(mktemp -d); trap 'rm -rf "$META"' EXIT
cp "$HERE"/*.js "$HERE/export-poses.mjs" "$META"/ && ln -s "$LIB/node_modules" "$META/node_modules"
(cd "$META" && node export-poses.mjs "$POSES" "$@") > /dev/null
IDS=${*:-$(cd "$POSES" && ls *.json | sed 's/\.json$//')}

# 3. çizim ve kodlama
for id in $IDS; do
  dir=$FRAMES/$id; rm -rf "$dir"
  "$BL" -b "$WORK/work/scene.blend" --python "$HERE/blender/render_ex.py" -- "$POSES/$id.json" "$dir" --size "$SIZE" --samples "$SAMPLES" > "$dir.log" 2>&1 \
    || { echo "çizim hatası $id (günlük: $dir.log)" >&2; exit 1; }
  read -r n still < <("$PY" -c "import json;d=json.load(open('$POSES/$id.json'));n=len(d['frames']);print(n, round(d['still']*n)%n)")
  "$FF" -v error -y -f lavfi -i "color=white:s=${SIZE}x${SIZE}:r=30" -framerate 30 -i "$dir/%04d.png" \
    -filter_complex "[0][1]overlay=shortest=1,scale=360:360:flags=lanczos,format=yuv420p" -an -c:v libx264 -preset slow -crf 24 -movflags +faststart "$OUT/clip/$id.mp4"
  "$PY" -c "
from PIL import Image
im = Image.open('$dir/$(printf %04d "$still").png').convert('RGBA'); bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im)
bg.convert('RGB').resize((360, 360), Image.LANCZOS).save('$OUT/still/$id.webp', 'WEBP', quality=82, method=6)"
  printf '%s  %s kare  %s KB\n' "$id" "$n" "$(( $(stat -f %z "$OUT/clip/$id.mp4") / 1024 ))"
done

# 4. uygulamanın listesi: hem klibi hem duruk resmi olan her hareket
"$PY" - "$OUT" "$ROOT/frontend/src/lib/idman-media-ids.json" <<'PY'
import json, os, sys
out, dest = sys.argv[1:]
ids = sorted(f[:-4] for f in os.listdir(os.path.join(out, 'clip')) if f.endswith('.mp4') and os.path.exists(os.path.join(out, 'still', f[:-4] + '.webp')))
open(dest, 'w').write(json.dumps(ids, indent=0).replace('\n', '') + '\n')
print(len(ids), 'hareket ->', os.path.relpath(dest))
PY
