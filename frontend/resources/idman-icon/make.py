#!/usr/bin/env python3
"""İdman ikonları ve açılış ekranları: full.png ve fg.png'den (render.mjs) bütün platform dosyalarını üretir.
Kullanım (frontend/ içinden):  ~/lemo-opuscar/.venv/bin/python resources/idman-icon/make.py
Yazdıkları: public/icon-{180,512}.png, iOS AppIcon (1024) ve Splash (2732), Android mipmap-*/ic_launcher{,_round,_foreground,_background}.png
ve drawable*/splash.png. Alternatif ikonlar ayrı: scripts/app-icons.mjs."""
import os, glob
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); FE = os.path.dirname(os.path.dirname(HERE))
RES = os.path.join(FE, 'android/app/src/main/res'); IOS = os.path.join(FE, 'ios/App/App/Assets.xcassets')
full = Image.open(os.path.join(HERE, 'full.png')).convert('RGB')
fg = Image.open(os.path.join(HERE, 'fg.png')).convert('RGBA')
LANCZOS = Image.Resampling.LANCZOS

def mask(size, shape, radius=0.22):
    k = 4; m = Image.new('L', (size * k, size * k), 0); d = ImageDraw.Draw(m)
    if shape == 'circle': d.ellipse((0, 0, size * k - 1, size * k - 1), fill=255)
    else: d.rounded_rectangle((0, 0, size * k - 1, size * k - 1), radius=int(size * k * radius), fill=255)
    return m.resize((size, size), LANCZOS)

def save(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, optimize=True); return path

out = []
# web ve iOS: kare, saydamlıksız (Apple alfa kanalı kabul etmez)
for n in (180, 512): out.append(save(full.resize((n, n), LANCZOS), os.path.join(FE, f'public/icon-{n}.png')))
out.append(save(full.resize((1024, 1024), LANCZOS), os.path.join(IOS, 'AppIcon.appiconset/AppIcon-512@2x.png')))
# Android: eski tip (yuvarlak kare ve daire) + uyarlanabilir katmanlar (108 dp, xml'de %16,7 içeri çekilir)
bg_layer = full.copy()
ImageDraw.Draw(bg_layer)   # zemin: dambılsız yeşil degrade, aşağıda yeniden çizilir
g = Image.new('RGB', (1024, 1024)); px = g.load()
for y in range(1024):
    for x in range(1024):
        r = min(1, ((x - 400) ** 2 + (y - 320) ** 2) ** .5 / 760)
        px[x, y] = tuple(int(a + (b - a) * r) for a, b in zip((0x3f, 0x8f, 0x78), (0x24, 0x58, 0x48)))
for dpi, k in {'ldpi': .75, 'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    n, a = round(48 * k), round(108 * k); d = os.path.join(RES, f'mipmap-{dpi}')
    sq = full.resize((n, n), LANCZOS).convert('RGBA'); sq.putalpha(mask(n, 'round')); out.append(save(sq, os.path.join(d, 'ic_launcher.png')))
    ci = full.resize((n, n), LANCZOS).convert('RGBA'); ci.putalpha(mask(n, 'circle')); out.append(save(ci, os.path.join(d, 'ic_launcher_round.png')))
    out.append(save(fg.resize((a, a), LANCZOS), os.path.join(d, 'ic_launcher_foreground.png')))
    out.append(save(g.resize((a, a), LANCZOS).convert('RGBA'), os.path.join(d, 'ic_launcher_background.png')))
# açılış ekranları: ortada yuvarlak köşeli ikon; gündüz açık, gece koyu zemin
def splash(w, h, night):
    im = Image.new('RGBA', (w, h), (0x0c, 0x0e, 0x12, 255) if night else (0xf2, 0xf2, 0xf7, 255))
    n = round(min(w, h) * .3); ic = full.resize((n, n), LANCZOS).convert('RGBA'); ic.putalpha(mask(n, 'round'))
    im.alpha_composite(ic, ((w - n) // 2, (h - n) // 2)); return im
for f in glob.glob(os.path.join(RES, 'drawable*/splash.png')):
    w, h = Image.open(f).size; out.append(save(splash(w, h, '-night' in f), f))
for f in glob.glob(os.path.join(IOS, 'Splash.imageset/*.png')):
    w, h = Image.open(f).size; out.append(save(splash(w, h, f.endswith('-dark.png')), f))
print(len(out), 'dosya yazıldı')
