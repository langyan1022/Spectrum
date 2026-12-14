from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import lameenc

rate = 44100
beat = 60 / 108
tau = np.pi * 2
rng = np.random.default_rng(8804)
mix = np.zeros((round((128*beat+5)*rate),2))
room = np.zeros_like(mix)

def clock(duration):
    return np.arange(round(rate*duration))/rate

def env(t,a,r):
    return np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/r)

def hz(key):
    return 440*2**((key-69)/12)

def air(t,lo,hi):
    return sosfilt(butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos'),rng.normal(size=t.size))

def put(at,voice,level,pan=0,wet=.44):
    start=round((at*beat+.07)*rate)
    end=min(start+len(voice),len(mix))
    stereo=voice[:end-start,None]*level*np.sqrt([.5-pan*.5,.5+pan*.5])
    mix[start:end]+=stereo
    room[start:end]+=stereo*wet

def qin(at,key,level,pan,bend=0):
    t=clock(2.6)
    slide=np.clip((t-.15)*3.3,0,1)
    phi=np.cumsum(tau*hz(key+(bend+.12*np.sin(t*29))*slide+.27*np.exp(-38*t))/rate)
    v=0
    for n in range(1,17):
        y=phi*n*np.sqrt(1+.00017*n*n)
        v+=(np.sin(y)+.27*np.sin(y*1.003))*np.sin(.81*n)*np.exp(-(1.82+.55*n)*t)/n**.89
    v+=.24*air(t,1300,10500)*np.exp(-110*t)
    v*=env(t,.0018,.22)
    put(at,v,level,pan,.72)
    put(at+.747,v,level*.15,-pan,.45)

def chime(at,key,level):
    t=clock(4.25)
    f=hz(key)
    v=0
    for n,g in [(1,1),(2.006,.54),(2.53,.148),(3.012,.21),(4.73,.15),(6.83,.14),(9.31,.18)]:
        v+=g*np.sin(tau*n*f*t)*np.exp(-t*(.66+.084*n**1.65))
    v*=env(t,.002,.65)
    put(at,v,level,.25,1.)
    put(at+.32,v,level*.23,-.65,.7)

def orchestra(at,key,length,level,pan):
    t=clock(length*beat+.58)
    shade=np.sin(np.pi*np.clip(t/(length*beat+.1),0,1))
    f=hz(key)
    for detune,direction in [(-.0034,-1),(.0041,1)]:
        phase=tau*t*f*(1+detune)+.094*np.sin(31*t)+.17*np.sin(7.3*t)
        v=sum(np.sin(n*phase+rng.uniform(-1,1))*np.exp(-n*.095)/n**.97 for n in range(1,10))
        put(at,v*(.48+.52*shade)*env(t,.39,.71),level,pan+direction*.23,.64)

def drum(at,power,voice=0):
    t=clock(1.41)
    f=[53,93,146][voice]
    phi=tau*(f*t+2.11*(1-np.exp(-46*t))+.75*(1-np.exp(-165*t)))
    v=np.sin(phi)+.54*np.sin(1.57*phi)*np.exp(-4*t)+.29*np.sin(2.28*phi)*np.exp(-8*t)
    v=v*np.exp(-(4.25+voice*2.2)*t)+.88*air(t,490,6500)*np.exp(-101*t)
    put(at,v*env(t,.001,.19),power,[0,-.33,.42][voice],.26)

def rush(at,length,power,rise):
    t=clock(length*beat)
    v=(.62*air(t,340,2600)+.27*air(t,5400,15500))*env(t,.018,.16)
    put(at,v*(t/t[-1])**2 if rise else v*np.exp(-4*t),power,-.21,.79)

theme=[
    [(0,62,0),(1.48,65,2),(2.48,69,0),(3.5,72,0),(4,69,0),(5,67,-2),(6,62,0)],
    [(0,57,0),(.78,62,0),(1.52,65,0),(2.46,67,2),(3.54,72,0),(4.02,74,0),(5,72,-3),(6.02,69,0),(7,67,0)],
    [(0,65,0),(.48,67,0),(1,69,0),(2,72,2),(3.5,77,0),(4,76,-2),(5.48,72,0),(6,69,0),(7.01,72,0)],
    [(0,67,0),(1.52,69,0),(2,72,-3),(3.48,67,0),(4,65,-3),(5.49,60,0),(6,62,0)]
]
for phrase in range(16):
    start=phrase*8
    root,chord=[(38,[0,7,12,15]),(34,[0,7,12,16]),(41,[0,7,12,16]),(36,[0,7,12,14])][phrase%4]
    force=[.62,.86,.92,.82,1,1,1,.87,.45,.72,.96,1,1,1,.72,.4][phrase]
    held=phrase in [0,3,7,9,13]
    for i,n in enumerate(chord):
        orchestra(start,root+n,5.7 if held else 7.86,.061*force,(-1)**i*.33)
    if phrase==15:
        break
    qin(start,root+12,.24,-.12)
    chime(start,root+36,.127*force)
    drum(start,.61*force)
    if phrase in [1,4,10,12,14]:
        rush(start,3,.28,False)
    if phrase not in (0,8,14):
        for pos,g,k in [(1.48,.4,1),(2,.48,0),(2.76,.26,2),(3.22,.22,2),(4,.59,0),(5.51,.36,1),(6,.45,0),(7.23,.29,1),(7.56,.28,2)]:
            if held and pos>=6:
                continue
            drum(start+pos,g*force,k)
        for j,n in enumerate([0,7,12,19,12,7,12,19,0,7,12,19,12,7,19,12]):
            if held and j>=12:
                break
            qin(start+.5*j+.012,root+n,force*(.15 if j%2==0 else .092),(-1)**j*.57)
        for j in range(0,24 if held else 32,2):
            t=clock(.124)
            put(start+j*.25,air(t,6100,15600)*env(t,.003,.024)*np.exp(-47*t),.067 if j%4 else .033,.61,.19)
    for pos,key,bend in theme[phrase%4]:
        if held and pos>=6.25:
            continue
        qin(start+pos,key+12*(phrase in [4,8,12]),.23,.16,bend)
        if phrase in [5,6,10,11,13] and pos%2<.15:
            chime(start+pos+.02,key+12,.078)
    if held:
        for j,k in enumerate([50,53,57,60,62,65,69,72,74,77]):
            qin(start+5.85+j*.103,k,.121,-.58+j*.11)
        rush(start+4.8,2.38,.215,True)
        a,b=[int((start+x)*beat*rate) for x in [7.08,7.45]]
        mix[a:b]*=np.linspace(1,0,b-a)[:,None]
        mix[b:int((start+8)*beat*rate)]*=0
drum(120,.5)
qin(120,50,.31,.04)
chime(120,74,.13)
qin(122,62,.21,-.12)
for ch in range(2):
    t=clock(4.26)
    impulse=air(t,156,7600)*np.exp(-t*1.72)*env(t,.042,.2)
    impulse*=.72/np.linalg.norm(impulse)
    mix[:,ch]+=fftconvolve(room[:,ch],impulse)[:len(mix)]
mix=np.tanh(mix*1.77)*env(np.arange(len(mix))/rate,.03,4.1)[:,None]
mix*=.944/np.max(np.abs(mix))
encoder=lameenc.Encoder()
encoder.set_in_sample_rate(rate)
encoder.set_channels(2)
encoder.set_bit_rate(192)
encoder.set_quality(2)
out=Path(__file__).with_name('storm.mp3')
out.write_bytes(encoder.encode(np.int16(mix*32767).tobytes())+encoder.flush())
print(out,round(len(mix)/rate,2),round(20*np.log10(np.sqrt(np.mean(mix**2))),1))
