"""Kelime Pop ikon seti: E U D baloncuklari. Calistir: python3 scripts/make_icons.py"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
F = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
FS = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
S = 1024
C = 1400
OFF = 188

def grad(size):
    w, h = size
    a = Image.new('RGB', (w, h)); px = a.load()
    c = [(124, 58, 237), (236, 72, 153), (251, 146, 60)]
    for y in range(h):
        for x in range(w):
            t = (x / w * 0.5 + y / h * 0.5)
            if t < .5: u = t / .5; p, q = c[0], c[1]
            else: u = (t - .5) / .5; p, q = c[1], c[2]
            px[x, y] = tuple(int(p[i] + (q[i] - p[i]) * u) for i in range(3))
    return a

def sparkle(img, cx, cy, r, col=(255, 255, 255, 210)):
    ImageDraw.Draw(img).polygon([(cx, cy - r), (cx + r * .22, cy - r * .22), (cx + r, cy), (cx + r * .22, cy + r * .22), (cx, cy + r), (cx - r * .22, cy + r * .22), (cx - r, cy), (cx - r * .22, cy - r * .22)], fill=col)

# ust renk, alt renk, kenar, harf
STY = {
    'W': ((255, 255, 255), (226, 214, 255), (150, 120, 215), (110, 40, 230)),
    'Y': ((255, 238, 100), (255, 178, 0), (205, 120, 0), (170, 10, 80)),
    'B': ((190, 235, 255), (90, 190, 250), (30, 120, 200), (10, 60, 140)),
}
ITEMS = [('E', 395, 370, 400, -5, 0, 'W'), ('U', 645, 385, 390, 5, 1, 'Y'), ('D', 520, 660, 395, -2, 0, 'B')]
FSZ = 0.74

def bubble(ch, w, rot, style, flip):
    T = 900
    mask = Image.new('L', (T, T), 0); d = ImageDraw.Draw(mask)
    h = int(w * 0.78); x0 = T // 2 - w // 2; y0 = T // 2 - h // 2 - 10
    d.rounded_rectangle((x0, y0, x0 + w, y0 + h), int(w * 0.26), fill=255)
    if flip: d.polygon([(x0 + w * 0.6, y0 + h - 4), (x0 + w * 0.86, y0 + h + w * 0.27), (x0 + w * 0.36, y0 + h - 4)], fill=255)
    else: d.polygon([(x0 + w * 0.4, y0 + h - 4), (x0 + w * 0.14, y0 + h + w * 0.27), (x0 + w * 0.64, y0 + h - 4)], fill=255)
    top, bot, edge, tc = STY[style]
    g = Image.new('RGBA', (T, T)); gp = g.load()
    for yy in range(T):
        t = min(1, max(0, (yy - y0) / (h + w * 0.27)))
        c = tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)) + (255,)
        for xx in range(T): gp[xx, yy] = c
    g.putalpha(mask)
    gl = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    ImageDraw.Draw(gl).rounded_rectangle((x0 + w * 0.08, y0 + h * 0.06, x0 + w * 0.92, y0 + h * 0.4), int(w * 0.2), fill=(255, 255, 255, 80))
    gl.putalpha(ImageChops.multiply(gl.split()[3], mask)); g.alpha_composite(gl)
    f = ImageFont.truetype(F, int(w * FSZ)); cy = y0 + h / 2 + 6
    sh = Image.new('RGBA', (T, T), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((T // 2 + 3, cy + 7), ch, font=f, fill=edge + (150,), anchor='mm')
    g.alpha_composite(sh); ImageDraw.Draw(g).text((T // 2, cy), ch, font=f, fill=tc + (255,), anchor='mm')
    tm = Image.new('L', (T, T), 0); ImageDraw.Draw(tm).text((T // 2, cy), ch, font=f, fill=255, anchor='mm')
    rim = Image.new('RGBA', (T, T), edge + (255,)); rim.putalpha(mask)
    base = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    for k in range(14, 0, -2): base.alpha_composite(rim, (0, k))
    sb = Image.new('RGBA', (T, T), (60, 0, 90, 255)); sb.putalpha(mask.point(lambda v: int(v * 0.55))); sb = sb.filter(ImageFilter.GaussianBlur(22))
    u = Image.new('RGBA', (T, T), (0, 0, 0, 0)); u.alpha_composite(sb, (0, 36)); u.alpha_composite(base); u.alpha_composite(g)
    R = Image.BICUBIC
    return u.rotate(rot, resample=R), mask.rotate(rot, resample=R), tm.rotate(rot, resample=R)

def cluster():
    lay = Image.new('RGBA', (C, C), (0, 0, 0, 0)); shp = Image.new('L', (C, C), 0); txt = Image.new('L', (C, C), 0)
    for ch, x, y, w, r, f, s in ITEMS:
        u, m, t = bubble(ch, w, r, s, f)
        pos = (x - 450 + OFF, y - 450 + OFF)
        lay.alpha_composite(u, pos)
        shp.paste(255, pos, m); txt.paste(255, pos, t)
    return lay, shp, txt

LAY, SHP, TXT = cluster()
BBOX = SHP.getbbox()

def fit(img, target, mode='RGBA'):
    """cluster katmanini bbox'i target px olacak sekilde SxS tuvale ortalar"""
    bw, bh = BBOX[2] - BBOX[0], BBOX[3] - BBOX[1]
    s = target / max(bw, bh)
    im = img.resize((int(C * s), int(C * s)), Image.LANCZOS)
    cx, cy = (BBOX[0] + BBOX[2]) / 2 * s, (BBOX[1] + BBOX[3]) / 2 * s
    out = Image.new(mode, (S, S), (0, 0, 0, 0) if mode == 'RGBA' else 0)
    out.paste(im, (int(S / 2 - cx), int(S / 2 - cy)))
    return out

import numpy as np
_a = np.argwhere(np.array(SHP) > 127)[:, ::-1].astype(float)  # x,y
_c = _a.mean(0)
for _i in range(300):  # kucuk cevreleyen daire merkezi (Badoiu-Clarkson)
    _far = _a[np.argmax(((_a - _c) ** 2).sum(1))]
    _c = _c + (_far - _c) / (_i + 2)
RAD = float(np.sqrt(((_a - _c) ** 2).sum(1).max()))

def fitc(img, radius, mode='RGBA'):
    """cluster'in en uzak noktasi merkezden 'radius' px olacak sekilde ortalar"""
    s = radius / RAD
    im = img.resize((int(C * s), int(C * s)), Image.LANCZOS)
    out = Image.new(mode, (S, S), (0, 0, 0, 0) if mode == 'RGBA' else 0)
    out.paste(im, (int(S / 2 - _c[0] * s), int(S / 2 - _c[1] * s)))
    return out

def mono(target):
    a = ImageChops.subtract(SHP, TXT.point(lambda v: 255 if v > 60 else 0))
    return fitc(a, target, 'L')

bg = grad((S, S))
def with_bg(target):
    full = bg.convert('RGBA')
    sparkle(full, 880, 130, 52); sparkle(full, 935, 210, 24); sparkle(full, 110, 905, 40)
    full.alpha_composite(fitc(LAY, target))
    return full

full = with_bg(400)
full.convert('RGB').save('assets/icon.png')
bg.save('assets/android-icon-background.png')
fitc(LAY, 305).save('assets/android-icon-foreground.png')
m = Image.new('RGBA', (S, S), (0, 0, 0, 255)); m.putalpha(mono(305)); m.save('assets/android-icon-monochrome.png')
fitc(LAY, 420).save('assets/splash-icon.png')
full.convert('RGB').resize((48, 48), Image.LANCZOS).save('assets/favicon.png')
na = mono(470).resize((96, 96), Image.LANCZOS)
n = Image.new('RGBA', (96, 96), (255, 255, 255, 255)); n.putalpha(na); n.save('assets/notification-icon.png')
full.convert('RGB').resize((512, 512), Image.LANCZOS).save('store/play-icon-512.png')
# feature graphic
W, H = 1024, 500
fgp = grad((W, H)).convert('RGBA')
ic = full.resize((300, 300), Image.LANCZOS)
mask = Image.new('L', (300, 300), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, 299, 299), 66, fill=255)
fgp.paste(ic, (80, 100), mask)
d = ImageDraw.Draw(fgp)
d.text((430, 190), 'Kelime Pop', font=ImageFont.truetype(F, 96), fill='white', anchor='lm')
d.text((434, 300), 'Dil öğren: kelime, widget, bildirim', font=ImageFont.truetype(FS, 32), fill=(255, 255, 255, 235), anchor='lm')
fgp.convert('RGB').save('store/feature-graphic-1024x500.png')
print('tamam')
