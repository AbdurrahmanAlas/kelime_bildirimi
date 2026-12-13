import numpy as np, wave
SR=44100; D=40; N=SR*D
L=np.zeros(N); R=np.zeros(N)
def add(sig,start,pan=0.0,gain=1.0):
    i=int(start*SR); n=min(len(sig),N-i)
    if n<=0: return
    L[i:i+n]+=sig[:n]*gain*(1-max(pan,0)); R[i:i+n]+=sig[:n]*gain*(1+min(pan,0))
def env(n,a,r):
    e=np.ones(n); na=int(a*SR); e[:na]=np.linspace(0,1,na); nr=min(int(r*SR),n); e[-nr:]*=np.linspace(1,0,nr)**2; return e
def pluck(f,dur=.5):
    t=np.arange(int(dur*SR))/SR
    s=np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*2*f*t)*np.exp(-t*8)+.15*np.sin(2*np.pi*3*f*t)*np.exp(-t*12)
    return s*np.exp(-t*5)*env(len(t),.004,.05)
def pad(f,dur):
    t=np.arange(int(dur*SR))/SR
    s=sum(np.sin(2*np.pi*f*d*t) for d in (1,1.003,.997))/3
    return s*env(len(t),.4,.6)
def bass(f,dur):
    t=np.arange(int(dur*SR))/SR
    return (np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*2*f*t))*env(len(t),.01,.15)*np.exp(-t*1.5)
def hat(vol=1):
    n=int(.06*SR); r=np.random.randn(n); r=np.diff(r,prepend=0); return r*np.exp(-np.arange(n)/SR*60)*vol
def kick():
    t=np.arange(int(.25*SR))/SR; f=120*np.exp(-t*18)+45
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*12)
def bell(f,dur=1.2):
    t=np.arange(int(dur*SR))/SR
    return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*4))*np.exp(-t*3.5)*env(len(t),.003,.05)
bpm=104; beat=60/bpm
# C, G, Am, F
chords=[(261.63,329.63,392.0),(196.0,246.94,293.66),(220.0,261.63,329.63),(174.61,220.0,261.63)]
roots=[130.81,98.0,110.0,87.31]
bar=4*beat
nb=int(D/bar)+1
for b in range(nb):
    c=chords[b%4]; t0=b*bar
    if t0>=D: break
    for f in c: add(pad(f,bar+.3),t0,gain=.05)
    add(bass(roots[b%4],bar*.5),t0,gain=.35); add(bass(roots[b%4],bar*.5),t0+bar*.5,gain=.3)
    # arpej (sekizlik)
    pat=[0,1,2,1,0,1,2,1]
    for k in range(8):
        f=c[pat[k]]*2
        add(pluck(f,.5),t0+k*beat/2,pan=(-.3 if k%2 else .3),gain=.22)
    if t0>=3.5:
        for k in range(4): add(kick(),t0+k*beat,gain=.45)
        for k in range(8): add(hat(.25 if k%2 else .4),t0+k*beat/2,pan=.2,gain=.35)
    if t0>=24:
        # melodi vurgusu
        mel=[c[2]*2,c[1]*2,c[2]*2,c[0]*4]
        for k,f in enumerate(mel): add(pluck(f,.8),t0+k*beat,gain=.18)
# bildirim "pop" sesleri (10.1+0.9, +2.9, +4.9)
for t in (11.0,13.0,15.0):
    add(bell(1318.5),t,gain=.28); add(bell(1760.0),t+.12,gain=.2)
# widget değişimi
for t in (17.9,19.7,21.7):
    add(pluck(880,.4),t,gain=.3); add(pluck(1174.7,.4),t+.1,gain=.25)
# CTA vurgu
add(bell(1046.5,2),34.5,gain=.3); add(bell(1568,2),34.65,gain=.2)
# ana fade
t=np.arange(N)/SR
g=np.minimum(1,t/1.5)*np.minimum(1,(D-t)/3)
L*=g; R*=g
m=max(np.abs(L).max(),np.abs(R).max()); L/=m/.85; R/=m/.85
x=np.stack([L,R],1); x=(x*32767).astype('<i2')
w=wave.open('music.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.tobytes()); w.close()
