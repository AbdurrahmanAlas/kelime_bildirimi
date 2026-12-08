"""Widget seçicide görünen önizleme resmini (koyu cam görünümü) üretir: assets/widget-preview.png"""
from PIL import Image, ImageDraw, ImageFont
W, H, R = 640, 360, 56
bold = '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
ital = '/usr/share/fonts/opentype/inter/InterDisplay-BoldItalic.otf'
img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
card = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(card)
d.rounded_rectangle((0, 0, W - 1, H - 1), R, fill=(8, 6, 8, 235))
img = Image.alpha_composite(img, card)
d = ImageDraw.Draw(img)
white, gold = (255, 255, 255, 255), (255, 214, 10, 255)
f1, f2 = ImageFont.truetype(bold, 66), ImageFont.truetype(ital, 33)
def center(text, y, font, fill, cx=W // 2):
    w = d.textlength(text, font=font)
    d.text((cx - w / 2, y), text, font=font, fill=fill)
a, b = 'nuance', 'ince fark'
wa, wb = d.textlength(a, font=f1), d.textlength(b, font=f1)
total = wa + wb + 60
x0 = W / 2 - total / 2
d.text((x0, 68), a, font=f1, fill=white)
d.line((x0 + wa + 30, 78, x0 + wa + 30, 150), fill=(255, 255, 255, 110), width=2)
d.text((x0 + wa + 60, 68), b, font=f1, fill=gold)
d.line((110, 178, W - 110, 178), fill=(255, 255, 255, 90), width=2)
center('The translation lost some nuance.', 200, f2, white)
center('Çeviri bazı ince anlamları kaybetti.', 252, f2, gold)
for cx, ch in ((52, '‹'), (W - 52, '›')):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse((cx - 28, H // 2 - 28, cx + 28, H // 2 + 28), fill=(255, 255, 255, 46))
    img = Image.alpha_composite(img, layer)
    d = ImageDraw.Draw(img)
    fnt = ImageFont.truetype(bold, 44)
    w = d.textlength(ch, font=fnt)
    d.text((cx - w / 2, H // 2 - 33), ch, font=fnt, fill=white)
img.save('assets/widget-preview.png')
print('ok', img.size)
