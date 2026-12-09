from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os
F='/usr/share/fonts/opentype/inter/Inter-Black.otf'
S=1024
def grad(size):
    w,h=size
    a=Image.new('RGB',(w,h))
    px=a.load()
    c=[(124,58,237),(236,72,153),(251,146,60)]
    for y in range(h):
        for x in range(w):
            t=(x/w*0.5+y/h*0.5)
            if t<.5: u=t/.5; p,q=c[0],c[1]
            else: u=(t-.5)/.5; p,q=c[1],c[2]
            px[x,y]=tuple(int(p[i]+(q[i]-p[i])*u) for i in range(3))
    return a
def bubble(d,box,tail,fill,r):
    d.rounded_rectangle(box,r,fill=fill)
    d.polygon(tail,fill=fill)
def glyphs(color1=(255,255,255,255),color2=(255,214,10,255),txt1=(124,58,237,255),txt2=(190,24,93,255),scale=1.0,shadow=True):
    L=Image.new('RGBA',(S,S),(0,0,0,0))
    def sc(v): return int(S/2+(v-S/2)*scale)
    def draw(layer):
        d=ImageDraw.Draw(layer)
        # back bubble (yellow, right-bottom)
        b2=(sc(430),sc(430),sc(800),sc(740))
        bubble(d,b2,[(sc(700),sc(720)),(sc(760),sc(820)),(sc(620),sc(735))],color2,int(70*scale))
        # front bubble (white, left-top)
        b1=(sc(200),sc(230),sc(630),sc(600))
        bubble(d,b1,[(sc(290),sc(580)),(sc(250),sc(700)),(sc(400),sc(590))],color1,int(80*scale))
    if shadow:
        sh=Image.new('RGBA',(S,S),(0,0,0,0)); draw(sh)
        a=sh.split()[3].point(lambda v:int(v*0.28))
        blk=Image.new('RGBA',(S,S),(60,0,80,255)); blk.putalpha(a)
        blk=blk.filter(ImageFilter.GaussianBlur(18))
        L.alpha_composite(blk,(0,16))
    draw(L)
    d=ImageDraw.Draw(L)
    f=ImageFont.truetype(F,int(300*scale))
    d.text((sc(415),sc(415)),'A',font=f,fill=txt1,anchor='mm')
    f2=ImageFont.truetype(F,int(250*scale))
    d.text((sc(615),sc(585)),'Ö',font=f2,fill=txt2,anchor='mm')
    return L
bg=grad((S,S))
# sparkles on bg
def sparkle(img,cx,cy,r,col=(255,255,255,200)):
    d=ImageDraw.Draw(img)
    d.polygon([(cx,cy-r),(cx+r*.22,cy-r*.22),(cx+r,cy),(cx+r*.22,cy+r*.22),(cx,cy+r),(cx-r*.22,cy+r*.22),(cx-r,cy),(cx-r*.22,cy-r*.22)],fill=col)
full=bg.convert('RGBA')
sparkle(full,820,200,60); sparkle(full,880,290,28); sparkle(full,150,860,40)
full.alpha_composite(glyphs())
full.convert('RGB').save('assets/icon.png')
bg.save('assets/android-icon-background.png')
fg=glyphs(scale=0.78)
fg.save('assets/android-icon-foreground.png')
# monochrome
m=Image.new('RGBA',(S,S),(0,0,0,0)); a=glyphs(scale=0.78,shadow=False).split()[3]
m=Image.new('RGBA',(S,S),(0,0,0,255)); m.putalpha(a); m.save('assets/android-icon-monochrome.png')
sp=glyphs(); sp.save('assets/splash-icon.png')
full.convert('RGB').resize((48,48),Image.LANCZOS).save('assets/favicon.png')
# notification silhouette (white on transparent)
na=glyphs(scale=0.95,shadow=False).split()[3].resize((96,96),Image.LANCZOS)
n=Image.new('RGBA',(96,96),(255,255,255,255)); n.putalpha(na); n.save('assets/notification-icon.png')
# play icon
rounded=full.convert('RGB').resize((512,512),Image.LANCZOS); rounded.save('store/play-icon-512.png')
# feature graphic
W,H=1024,500
fgp=grad((W,H)).convert('RGBA')
ic=full.resize((300,300),Image.LANCZOS)
mask=Image.new('L',(300,300),0); ImageDraw.Draw(mask).rounded_rectangle((0,0,299,299),66,fill=255)
fgp.paste(ic,(80,100),mask)
d=ImageDraw.Draw(fgp)
d.text((430,190),'Kelime Pop',font=ImageFont.truetype(F,96),fill='white',anchor='lm')
d.text((434,300),'Dil öğren: kelime, widget, bildirim',font=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',32),fill=(255,255,255,235),anchor='lm')
fgp.convert('RGB').save('store/feature-graphic-1024x500.png')
