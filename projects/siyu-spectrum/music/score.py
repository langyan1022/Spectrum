from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import lameenc

rate=44100
tau=2*np.pi

def clock(seconds):
    return np.arange(round(rate*seconds))/rate

def edge(t,a,r):
    return np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/r)

def noise(t,lo,hi):
    return sosfilt(butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos'),rng.standard_normal(len(t)))

@lru_cache(192)
def voice(kind,n=60,d=1.0):
    t=clock(d)
    e=np.exp
    s=np.sin
    f=440*2**((n-69)/12)
    p=f*tau*t
    v=1-e(-12*t)
    if kind=='kick':
        x=s(tau*(f*t+2.45*(1-e(-43*t))+.91*(1-e(-204*t))))
        return edge(t,.001,.048)*e(-6*t)*(x+.42*noise(t,220,7300)*e(-79*t))
    if kind=='frame':
        return edge(t,.001,.06)*(s(p+4.81*v)*e(-13*t)+.52*noise(t,530,9600)*e(-23*t)+.36*s(1.51*p)*e(-16*t))
    if kind=='sand':
        return noise(t,6800,15100)*e(-7*t/d)*edge(t,.002,.04)
    if kind=='wash':
        return noise(t,500,11600)*edge(t,.07,.35)*e(-1.6*t)
    if kind=='bell':
        x=sum(g*s(p*k)*e(-t*a) for k,g,a in [(1,1,1.4),(1.003,.3,1.9),(2.47,.54,2.2),(3.88,.27,2.7),(5.9,.07,3.6),(8.12,.08,4.7)])
        return x*edge(t,.003,.28)
    if kind in ('zheng','pipa'):
        short=kind=='pipa'
        p+=.23*s(31*t)*v+f*(.0035 if short else .0014)*(1-e(-26*t))
        x=sum(s(p*i*(1+.00005*i*i))*s(i*(.49 if short else .93))*e(-(1.64+1.9*short+.4*i)*t)/i**.76 for i in range(1,16))
        return (x+.25*noise(t,1070,8500)*e(-86*t))*edge(t,.0018,.20)
    if kind=='pulse':
        x=s(p+3.6*s(p*2.002)*e(-10*t))+.22*s(3*p)
        return x*e(-6.2*t)*edge(t,.004,.15)
    if kind=='sub':
        return (s(p)+.38*s(2*p)+.14*s(3*p))*edge(t,.033,.095)
    if kind=='reed':
        p+=.139*v*s(t*31)-1.7*f/400*(1-e(-20*t))
        return edge(t,.12,.22)*(s(p)+.31*s(p*2)+.14*s(p*3)+.18*s(p*4)+.072*noise(t,1590,7600))
    x=sum(s(p*h+t*.67+.28*s(4*t))*e(-.053*h)/h**1.26 for h in range(1,10))
    x+=sum(s(p*h*.9977-.44*t+.19*s(3*t))/h**1.28 for h in range(1,7))
    return x*edge(t,.58,.74)

def play(at,kind,n,gain,duration,pan=0,wet=.52):
    x=voice(kind,n,duration)
    a=round(rate*(.041+beat*at))
    b=min(a+len(x),len(score))
    stereo=x[:b-a,None]*gain*np.sqrt([.5-.5*pan,.5+.5*pan])
    score[a:b]+=stereo
    hall[a:b]+=wet*stereo

def master(file):
    t=clock(3.96)
    for c in range(2):
        h=noise(t,195,6750)*edge(t,.043,.32)*np.exp(-1.56*t)
        h*=.87/np.linalg.norm(h)
        score[:,c]+=fftconvolve(hall[:,c],h)[:len(score)]
    x=np.tanh(1.42*score)*edge(np.arange(len(score))/rate,.056,3.87)[:,None]
    x*=.915/np.max(np.abs(x))
    enc=lameenc.Encoder()
    enc.set_in_sample_rate(rate)
    enc.set_channels(2)
    enc.set_bit_rate(192)
    enc.set_quality(2)
    dest=Path(__file__).with_name(file+'.mp3')
    dest.write_bytes(enc.encode(np.int16(x*32767).tobytes())+enc.flush())
    print(file,round(len(x)/rate,1),'s',round(20*np.log10(np.sqrt(np.mean(x*x))),1),'dB')

charts=[
    ('dawn',88,24,38,[0,-5,-2,2,-4,-5,-2,0],[12,14,19,21,24,21,19,14,7,12,14,19,21,19,16,12]),
    ('horizon',126,32,38,[0,0,-4,-4,3,-2,-4,-2],[12,19,24,27,26,24,19,17,14,12,7,14,15,14,12,10]),
    ('silk',108,28,40,[0,5,3,-2,0,-4,-2,0],[19,22,24,26,24,19,17,15,12,15,17,19,22,19,17,12]),
    ('orbit',98,24,35,[0,3,7,5,-2,3,-2,0],[24,19,15,14,12,14,15,19,22,24,27,26,22,19,14,12])
]
for k,(file,tempo,bars,tonic,roots,melody) in enumerate(charts):
    rng=np.random.default_rng(550+k)
    beat=60/tempo
    score=np.zeros((round((bars*4*beat+4.5)*rate),2))
    hall=np.zeros_like(score)
    voice.cache_clear()
    for bar in range(bars):
        start=bar*4
        root=tonic+roots[bar%8]
        minor=(roots[bar%8] in [0,5,7] and k!=0) or (k==0 and roots[bar%8] in [-5,-4,2])
        keys=[root,root+7,root+12,root+15+int(not minor),root+19,root+24]
        lead=['zheng','pulse','pipa','bell'][k]
        level=[.64,.8,1.,.92,.85,.78,1.,.94][bar%8]
        if bar in [bars-1,8,16]: level*=.58
        for j in (0,2,3,4):
            play(start,'strings',keys[j]+(12 if j==2 else 0),.037,5.4*beat,(-1)**j*(.23+.122*j),.71)
        rhythm=[[0,2.5],[0,1,2,3],[0,1.5,2.75,3.5],[0,2,3.5]][k]
        if bar in [0,8,16,bars-1]: rhythm=rhythm[:1]
        for i,offset in enumerate(rhythm):
            play(start+offset,'kick',32+k,.77*level*(1 if i==0 or k==1 else .71),1.08,0,.14)
        if bar%4==2 or bar==0: play(start,'wash',60,.068,3.6,.46,.82)
        if k==1:
            for i in range(4):
                play(start+i+.31,'sub',root,.43*level,.64*beat,0,.07)
                play(start+i+.5,'sand',60,.127,.37,-.28,.35)
                if i%2: play(start+i,'frame',51,.272,.37,.16,.31)
        else:
            play(start+.13,'sub',root,.18*level,2.6*beat,0,.141)
            if k==2 or bar%8 in [2,3,5,6,7]:
                for i in range(8):
                    play(start+i*.5,'sand',60,.039+.034*(i%2),.213+i%2*.08,(-1)**i*.58)
                for offset in ([.75,1,2,2.5,3.75] if k==2 else [1,3]):
                    play(start+offset,'frame',51+round(offset),.199*level,.63,-.32)
        pattern=[[1,2,4,3,5,4,2,3],[2,4,3,5,2,4,5,3],[0,2,3,4,1,2,4,3],[2,3,4,5,3,2,4,1]][k]
        for i,j in enumerate(pattern):
            if bar in [8,16,bars-1] and i%2: continue
            step=start+.5*i+.028*(i%2)*(k!=1)
            play(step,'zheng' if k==3 else lead,keys[j]+12,.115*level,2.12,(-1)**i*.48,.58)
            if k==1 and bar%8>=2:
                play(step+.25,lead,keys[j]+24,.094*level,.72,(-1)**(i+1)*.68)
        for i,off in enumerate([[0,1.4,2,3],[0,1.5,2.25,3.5],[0,.75,1.5,3],[0,1.5,2.5,3.5]][k]):
            if i==3 and bar%2:continue
            n=tonic+12+melody[(bar*4+i+bar//8*5)%16]
            solo='reed' if k==0 and bar%8 in [1,2,3,6,7] else lead
            length=1.39*beat if solo=='reed' else 3.25
            play(start+off,solo,n,[.197,.183,.3,.182][k],length,-.088,.85)
            play(start+off+.754,solo,n,.033,length,.65,.61)
            if k==2 and i==3:
                for j in range(1,6):play(start+off+.143*j,solo,n,.15-.012*j,1,.066*(-1)**j)
        if bar%4==3:
            for i,j in enumerate([0,1,2,3,4,5,4,3]):
                play(start+2.94+.13*i,lead,keys[j]+12,.104,1.31,(i-4)*.176)
    master(file)
