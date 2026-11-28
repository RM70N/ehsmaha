#!/usr/bin/env python3
"""Original sound design + scratch voice-over for the EHSMAHA commercial. All audio is synthesized here (numpy) -> no third-party licences.
VO is espeak-ng (open-source, GPL, robotic) = SCRATCH/GUIDE track only; replace voiceover/ehsmaha-voiceover.wav with a real Saudi performer."""
import json, subprocess, wave, numpy as np, os, sys
SR=48000; DUR=60.0; N=int(SR*DUR); rng=np.random.default_rng(7)
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def t(n): return np.arange(int(n))/SR
def env(n,a=0.005,d=0.2,s=0.0,r=0.1):
    x=np.zeros(int(n)); na=int(a*SR); nd=int(d*SR); x[:na]=np.linspace(0,1,na,endpoint=False) if na else 0
    x[na:na+nd]=np.linspace(1,s,nd) if na+nd<=n else x[na:na+nd]; x[na+nd:]=s; nr=int(r*SR); x[-nr:]*=np.linspace(1,0,nr) if nr else 1; return x
def lp(x,fc):  # one-pole lowpass (vectorised via cumulative filter using scipy-less approach)
    a=np.exp(-2*np.pi*fc/SR); y=np.empty_like(x); acc=0.0
    for i in range(len(x)): acc=(1-a)*x[i]+a*acc; y[i]=acc
    return y
def lpf_fast(x,fc,order=2):
    # FFT brickwall-ish smooth lowpass (fast): fine for sound design
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=1/(1+(f/fc)**(2*order)); return np.fft.irfft(X*g,len(x))
def hpf_fast(x,fc,order=2):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=1-1/(1+(f/fc)**(2*order)); return np.fft.irfft(X*g,len(x))
def add(buf,x,at,gain=1.0,pan=0.0):
    i=int(at*SR); 
    if i>=N: return
    x=x[:N-i]; l=gain*np.cos((pan+1)*np.pi/4); r=gain*np.sin((pan+1)*np.pi/4)
    buf[0,i:i+len(x)]+=x*l; buf[1,i:i+len(x)]+=x*r
def kick(g=1.0):
    n=int(.32*SR); tt=t(n); f=45+110*np.exp(-tt*28); ph=2*np.pi*np.cumsum(f)/SR; return np.sin(ph)*np.exp(-tt*9)*g+ rng.standard_normal(n)*np.exp(-tt*120)*.15
def clap():
    n=int(.22*SR); tt=t(n); x=hpf_fast(rng.standard_normal(n),900)*np.exp(-tt*22); x+=np.roll(x,int(.011*SR))*.6; return x*.5
def hat(open_=False):
    n=int((.25 if open_ else .06)*SR); tt=t(n); return hpf_fast(rng.standard_normal(n),7000)*np.exp(-tt*(18 if open_ else 70))*.35
def bass(f,dur):
    n=int(dur*SR); tt=t(n); x=np.sin(2*np.pi*f*tt)+.35*np.sin(2*np.pi*2*f*tt)*np.exp(-tt*6)+.12*np.sign(np.sin(2*np.pi*f*tt)); return x*env(n,.004,dur*.6,.5,.05)*.55
def pluck(f,dur=.22):
    n=int(dur*SR); tt=t(n); x=sum(np.sin(2*np.pi*f*k*tt+k)*(1/k) for k in (1,2,3,4))*np.exp(-tt*14); return x*.28
def pad(f,dur):
    n=int(dur*SR); tt=t(n); x=0
    for d in (-.008,0,.008): x=x+np.sign(np.sin(2*np.pi*f*(1+d)*tt))*.5+np.sin(2*np.pi*f*(1+d)*tt)
    return lpf_fast(x,1400)*env(n,dur*.35,.01,1,dur*.35)*.12
def riser(dur,f0=300,f1=9000):
    n=int(dur*SR); tt=t(n); nz=rng.standard_normal(n); out=np.zeros(n); seg=8
    for s in range(seg):
        a,b=n*s//seg,n*(s+1)//seg; fc=f0*(f1/f0)**(s/seg); out[a:b]=hpf_fast(nz[a:b],fc,2)
    return out*np.linspace(0,1,n)**2*.5
def boom(dur=1.6):
    n=int(dur*SR); tt=t(n); f=38+60*np.exp(-tt*5); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*2.2)
    nz=lpf_fast(rng.standard_normal(n),1800)*np.exp(-tt*5)*.5; return x*.9+nz
def ping(f,dur=.5,g=.4): 
    n=int(dur*SR); tt=t(n); return (np.sin(2*np.pi*f*tt)+.4*np.sin(2*np.pi*f*2.01*tt))*np.exp(-tt*7)*g
def blip(f,dur=.09): 
    n=int(dur*SR); tt=t(n); return np.sin(2*np.pi*f*tt)*env(n,.002,dur*.8,0,.01)*.3

mus=np.zeros((2,N)); fx=np.zeros((2,N))
BPM=128; beat=60/BPM; 
prog=[(36.71,[146.83,174.61,220.0]),(29.14,[116.54,146.83,174.61]),(43.65,[174.61,220.0,261.63]),(32.70,[130.81,164.81,196.0])]  # Dm Bb F C (bass, chord)
def section_level(tm):  # music intensity per time
    if tm<4: return 0.35
    if tm<9: return 0.6
    if tm<22: return 0.8
    if tm<29: return 1.0
    if tm<36: return 0.0   # dark room: drop (handled separately)
    if tm<50: return 1.0
    if tm<55: return 0.45
    return 1.1
bars=int(DUR/(beat*4))+1
for bi in range(bars):
    t0=bi*beat*4; bf,ch=prog[bi%4]
    for b in range(4):
        tb=t0+b*beat; lvl=section_level(tb)
        if tb>=DUR: break
        dark=29.4<=tb<36.2
        if tb>=3.9 and not dark and lvl>0 and (tb<50 or tb>=55.1 or b%2==0):
            add(mus,kick(),tb,.9*min(1,lvl+.1))
        if dark and b==0 and bi%2==0: add(mus,kick(.8)*.6,tb,.7)       # heartbeat
        if tb>=3.9 and not dark and b in (1,3) and tb>=9: add(mus,clap(),tb,.55*min(lvl,1))
        for h in (0,1):
            th=tb+h*beat/2
            if th>=8 and not dark and th<DUR: add(mus,hat(h==1),th,.45*min(lvl,1),pan=.25 if h else -.25)
    # bass
    for e in range(8):
        tb=t0+e*beat/2; lvl=section_level(tb)
        if 4<=tb<DUR and lvl>0 and not (29.4<=tb<36.2) and not (50<=tb<55 and e%2): add(mus,bass(bf*(2 if e%4==3 else 1),beat*.45),tb,.7*min(lvl,1))
    # arp 16ths
    for s in range(16):
        tb=t0+s*beat/4; lvl=section_level(tb)
        if tb<DUR and tb>=9 and lvl>0.5 and not (29.4<=tb<36.2):
            f=ch[[0,1,2,1,2,1,0,2][s%8]]*(2 if s%4==2 else 1); add(mus,pluck(f),tb,.5*min(lvl,1),pan=(-.4+.8*((s%8)/8)))
    # pad
    for f in ch: add(mus,pad(f,beat*4),t0,.8 if tb<50 else 1)
# dark-room texture: low drone + tick
add(mus,lpf_fast(rng.standard_normal(int(6.8*SR)),220)*np.hanning(int(6.8*SR))*.9,29.4,.5)
for k in range(14): add(fx,blip(1800,.03)*.6,29.9+k*.46,.18)      # soft mechanical ticks
# ---- FX: transitions / impacts at scene boundaries
for tb in (4.0,9.0,14.0,22.0,29.0,36.0,43.0,50.0,55.0):
    add(fx,riser(1.3),tb-1.3,.55); add(fx,boom(1.4),tb,.8 if tb!=29.0 else .5)
add(fx,riser(2.0,200,12000),53.2,.0)  # (reserved)
# scene1: chat notifications
for k,(tm,f) in enumerate([(.2,1320),(.9,990),(1.55,1480),(2.1,1175),(2.6,1568),(3.05,1760)]): add(fx,blip(f),tm,.55); add(fx,ping(f*2,.25,.12),tm,.55,pan=(-.5+k*.2))
add(fx,boom(1.0),3.0,.35)
# scene3: three hits on numbers
for tm in (9.6,11.1,12.5): add(fx,boom(.9)*.8,tm,.7); add(fx,ping(880,.6,.3),tm,.7)
# scene4: UI clicks (selection, type, connect)
for tm in (15.0,16.1,17.3,18.35,18.55,18.75,18.95,19.15,19.9,20.6): add(fx,blip(2400,.03),tm,.5); add(fx,blip(1200,.05)*.6,tm,.5)
add(fx,ping(1568,.8,.5),19.9,.55); add(fx,ping(2093,.8,.4),19.9,.55)  # "connected" chime
# scene5-7 countdown/answer/win
for tm in (24.0,24.5,25.0): add(fx,blip(900,.1),tm,.5)
add(fx,ping(1046,1.0,.5),27.3,.6)
for tm in (38.0,38.5,39.0,39.5): add(fx,blip(1500,.07),tm,.5)
add(fx,ping(1318,.8,.5),41.0,.55); add(fx,ping(1760,.8,.4),41.0,.55)
# scene8 whooshes on cuts
for tm in (43.9,44.9,45.9,46.9,47.9,48.9): add(fx,riser(.5,1500,12000)*.7,tm-.4,.35)
# scene10 brand signature (rising 3-note motif + chord)
for k,f in enumerate((587.33,698.46,880.0)): add(fx,ping(f,1.4,.5),55.15+k*.12,.7)
for f in (293.66,349.23,440.0,587.33): add(fx,pad(f,3.6)*3.2,55.2,.9)
add(fx,boom(2.2),55.15,1.0); add(mus,kick(1.2),55.15,1.0)
# --- music "dim" ramp-out for clean end
fade=np.ones(N); fn=int(.35*SR); fade[-fn:]=np.linspace(1,0,fn)
sd=(mus*.9+fx)*fade
# ---- voice
lines=json.load(open(f'{ROOT}/voiceover/lines.json')); vo=np.zeros((2,N)); duck=np.zeros(N)
for l in lines:
    slot=l['end']-l['start']; spd=165
    for _ in range(4):
        subprocess.run(['espeak-ng','-v','ar','-s',str(int(spd)),'-p','44','-w','/tmp/_vo.wav',l['text']],check=True)
        w=wave.open('/tmp/_vo.wav'); d=w.getnframes()/w.getframerate(); w.close()
        if d<=slot*1.0: break
        spd=min(280,spd*d/slot*1.02)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/_vo.wav','-ar',str(SR),'-ac','1','-af','highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,volume=2.2','/tmp/_vo48.wav'],check=True)
    w=wave.open('/tmp/_vo48.wav'); x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float64)/32768; w.close()
    add(vo,x,l['start'],.9); i=int(l['start']*SR); duck[i:i+len(x)]=1; l['_dur']=round(len(x)/SR,2); l['_speed']=int(spd)
# smooth duck envelope (attack 40ms/release 250ms)
k=int(.12*SR); duck=np.convolve(duck,np.ones(k)/k,'same'); duck=np.clip(duck*1.4,0,1)
g=1-duck*0.58  # about -7.5 dB under VO
mixv=sd*g+vo
def master(x,out,target_peak=0.89):
    x=np.tanh(x*1.15)/np.tanh(1.15); p=np.max(np.abs(x)); x=x/p*target_peak
    pcm=(np.clip(x.T,-1,1)*32767).astype(np.int16); w=wave.open(out,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
os.makedirs(f'{ROOT}/audio',exist_ok=True)
master(sd,f'{ROOT}/audio/_sd_raw.wav'); master(mixv,f'{ROOT}/audio/_mix_raw.wav'); master(vo,f'{ROOT}/voiceover/ehsmaha-voiceover.wav',0.9)
json.dump([{k:v for k,v in l.items()} for l in lines],open(f'{ROOT}/voiceover/lines.rendered.json','w'),ensure_ascii=False,indent=1)
print('ok',[(l['id'],l['_dur'],l['_speed']) for l in lines])
