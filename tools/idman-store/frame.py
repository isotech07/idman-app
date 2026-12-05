#!/usr/bin/env python3
"""İdman mağaza görüntüleri: ham ekranların üstüne Türkçe başlık, koyu zemin ve yuvarlak köşeler.
   python3 tools/idman-store/frame.py <ham klasör> <çıktı klasörü>
Font: Baloo 2 (SIL OFL), tools/idman-store/Baloo2.ttf."""
import os, sys
from PIL import Image, ImageDraw, ImageFont

RAW, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, 'Baloo2.ttf')
SIZE = {'ios': (1290, 2796), 'android': (1080, 1920)}
CAPTIONS = {
    '1-ana': ('Haftanı planla,', 'her antrenmanı kaydet'),
    '2-hareket': ('Her hareket', '3D animasyonla, doğru formda'),
    '3-antrenman': ('Setlerini', 'saniyeler içinde kaydet'),
    '4-plan': ('Hazır programlar', 'ya da kendi rutinlerin'),
    '5-istatistik': ('İlerlemeni', 'gör, rekorlarını kır'),
    '6-pro': ('İdman Pro ile', 'antrenmanının tamamı'),
}
BG, YEL, WHITE = (12, 14, 18), (242, 193, 78), (245, 245, 240)
os.makedirs(OUT, exist_ok=True)

def font(px):
    f = ImageFont.truetype(FONT, px)
    try: f.set_variation_by_name('ExtraBold')
    except Exception: pass
    return f

def rounded(im, r):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], r, fill=255)
    out = Image.new('RGBA', im.size); out.paste(im, (0, 0), m); return out

for f in sorted(os.listdir(RAW)):
    if not f.endswith('.png'): continue
    kind, name = f[:-4].split('-', 1)
    W, H = SIZE[kind]
    canvas = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(canvas)
    # yumuşak sarı ışık
    glow = Image.new('L', (W, H), 0); ImageDraw.Draw(glow).ellipse([-W * .3, -H * .25, W * 1.3, H * .35], fill=60)
    canvas.paste(Image.new('RGB', (W, H), (60, 52, 30)), (0, 0), glow)
    top, bottom = CAPTIONS[name]
    s1, s2 = int(W * .085), int(W * .068)
    y = int(H * .045)
    for text, size, col in [(top, s1, YEL), (bottom, s2, WHITE)]:
        fnt = font(size); w = d.textlength(text, font=fnt)
        d.text(((W - w) / 2, y), text, font=fnt, fill=col); y += int(size * 1.15)
    shot = Image.open(os.path.join(RAW, f)).convert('RGB')
    sw = int(W * .84); sh = int(shot.height * sw / shot.width)
    room = H - y - int(H * .03)
    if sh > room: sh = room; sw = int(shot.width * sh / shot.height)
    shot = rounded(shot.resize((sw, sh), Image.LANCZOS), int(sw * .07))
    canvas.paste(shot, ((W - sw) // 2, y + int(H * .025)), shot)
    canvas.save(os.path.join(OUT, f), optimize=True)
    print(f, canvas.size)
