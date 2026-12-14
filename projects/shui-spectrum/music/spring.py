from pathlib import Path
import lameenc
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

rate=44100
beat=60/84
tau=2*np.pi
rng=np.random.default_rng(8844)
score=np.zeros((round((96*beat+5)*rate),2))
hall=np.zeros_like(score)

def timer(sec):
    return np.arange(round(rate*sec))/rate

def pitch(note):
    return 440*2**((note-69)/12)

def env(t,rise,fade):
    return np.minimum(1,t/rise)*np.minimum(1,(t[-1]-t)/fade)

def air(t,lo,hi):
    filt=butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos')
    return sosfilt(filt,rng.standard_normal(len(t)))

def place(pos,data,gain,pan=0,wet=.42):
    i=round((pos*beat+.064)*rate)
    end=min(len(score),i+len(data))
    s=data[:end-i,None]*gain*np.sqrt([.5-.5*pan,.5+.5*pan])
    score[i:end]+=s
    hall[i:end]+=wet*s

def droplet(pos,note,gain,pan):
    t=timer(1.5)
    base=pitch(note)
    bubble=tau*base*(t-.017*(1-np.exp(-39*t)))
    sound=np.sin(bubble)*np.exp(-34*t)+.4*air(t,1450,7500)*np.exp(-111*t)
    sound+=.47*np.sin(tau*base*t)*np.exp(-6.7*t)+.128*np.sin(tau*2.021*base*t)*np.exp(-11*t)
    place(pos,sound*env(t,.002,.23),gain,pan,.98)
    place(pos+.736,sound,gain*.144,-pan,.4)

def harp(pos,n,gain,pan):
    t=timer(3.8)
    p=tau*pitch(n)*(t+.00052*(1-np.exp(-24*t))+.000097*np.sin(22*t))
    x=0
    for i in range(1,13):
        h=p*i*np.sqrt(1+.000147*i*i)
        x+=np.sin(h)*np.sin(i*1.21)*np.exp(-(1.16+.56*i)*t)/i**.72
    x+=.29*air(t,1350,8800)*np.exp(-91*t)
    place(pos,x*env(t,.003,.26),gain,pan,.55)

def reed(pos,n,length,slide):
    t=timer(length*beat+.24)
    pitchbend=slide*np.clip((t-length*beat*.59)*6.,0,1)
    vibrato=.119*np.sin(31*t)*np.minimum(t*3,1)
    p=np.cumsum(tau*pitch(n+vibrato+pitchbend-1.68*np.exp(-19*t))/rate)
    x=np.sin(p)+.189*np.sin(2*p+.16)+.116*np.sin(3*p+.94)
    x+=air(t,1440,8300)*(.094+.43*np.exp(-9*t))
    x*=env(t,.118,.324)*(.66+.34*np.sin(t*np.pi/t[-1]))
    place(pos,x,.191,-.12,1.)
    place(pos+1.5,x,.044,.34,.82)

def bass(pos,gain):
    t=timer(1.73)
    p=tau*(56*t+1.76*(1-np.exp(-43*t))+1.15*(1-np.exp(-127*t)))
    x=np.sin(p)+.454*np.sin(1.498*p)*np.exp(-5*t)
    x+=.68*air(t,163,4850)*np.exp(-81*t)
    place(pos,x*np.exp(-4.4*t)*env(t,.001,.18),gain,0,.194)

def pad(pos,keys):
    t=timer(4.66*beat)
    for pan in [-.77,.77]:
        x=0
        for key in keys:
            phase=pitch(key)*tau*t*(1+pan*.0018)+.32*np.sin(17*t)
            x+=np.sin(phase)+.39*np.sin(2*phase)+.26*np.sin(3*phase)
        place(pos,x*env(t,.58,.94),.065,pan,.744)

motifs=[
    [(0,74,1.1,0),(1.57,76,.61,0),(2.47,79,1.42,2),(4.48,76,.53,0),(5.07,74,1.78,-2)],
    [(0,69,.66,0),(.97,72,.91,2),(2.26,76,.71,0),(3,74,.72,0),(4,69,2.76,-2)],
    [(.03,79,1.35,2),(1.53,79,.45,0),(2,76,.83,0),(3.02,74,1.17,0),(4.58,72,.73,0),(5.41,74,2,2)],
    [(0,76,1,-2),(1.44,72,.47,0),(2,69,1.49,0),(3.95,67,.41,0),(4.56,64,.47,0),(5,62,2.76,0)]
]
chords=[(38,45,50,53,57),(34,41,46,50,53),(41,48,53,57,60),(36,43,48,52,55),
        (31,38,43,46,50),(34,41,46,50,53),(36,43,48,52,55),(38,45,50,53,57)]
for bar in range(24):
    start=bar*4
    chord=chords[bar%8]
    pad(start,chord)
    level=[.51,.7,.84,1.,1.,.83,.79,.53][bar%8]*(.46 if bar==23 else 1.)
    bass(start,.64*level)
    if bar%8 in [2,3,4,5,6]:
        bass(start+2.01,.413*level)
        bass(start+3.51,.19*level)
    for i,j in enumerate([0,2,4,3,1,2,3,4]):
        if bar in [0,23] and i%2:
            continue
        harp(start+i/2+.019*(i%2),chord[j]+12,.21 if i%2==0 else .139,.39*(-1)**i)
    for i,n in enumerate([74,81,79,76]):
        if i in [1,3] and bar%2:
            continue
        droplet(start+.327+i*.994,n+12,.158 if i==0 else .096,.64*(-1)**i)
    if bar%4==3:
        for i,n in enumerate([62,64,67,69,72,74,76,79,81]):
            harp(start+2.56+i*.151,n,.079,.63-.16*i)
    if bar%2==0:
        for offset,n,d,bend in motifs[bar//2%4]:
            if bar<2:
                harp(start+offset,n,.232,-.19)
            else:
                reed(start+offset,n-12*(bar in [8,10]),d,bend)
for channel in [0,1]:
    t=timer(4.78)
    impulse=air(t,163,6680)*env(t,.047,.32)*np.exp(-1.29*t)
    impulse*=.71/np.linalg.norm(impulse)
    score[:,channel]+=fftconvolve(hall[:,channel],impulse)[:len(score)]
    t=np.arange(len(score))/rate
    score[:,channel]+=.018*air(t,310,4630)*(.72+.28*np.cos(.77*t))
score=np.tanh(score*1.59)*env(t,.085,4.57)[:,None]
score*=.944/np.max(np.abs(score))
encoder=lameenc.Encoder()
encoder.set_in_sample_rate(rate)
encoder.set_channels(2)
encoder.set_bit_rate(192)
encoder.set_quality(2)
dest=Path(__file__).with_name('spring.mp3')
dest.write_bytes(encoder.encode(np.int16(score*32767).tobytes())+encoder.flush())
print(dest,round(len(score)/rate,2),round(20*np.log10(np.sqrt(np.mean(score**2))),1))
