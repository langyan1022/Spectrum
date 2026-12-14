from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import lameenc

rate=44100
beat=60/96
tau=2*np.pi
rand=np.random.default_rng(3628)
score=np.zeros((round((128*beat+4)*rate),2))
send=np.zeros_like(score)

def clock(seconds):
    return np.arange(round(seconds*rate))/rate

def hz(note):
    return 440*2**((note-69)/12)

def env(t,a,r):
    return np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/r)

def air(t,lo,hi):
    return sosfilt(butter(2,[lo,hi],btype='bandpass',output='sos',fs=rate),rand.normal(size=len(t)))

def play(at,x,volume,pan=0,wet=.57):
    i=int((at*beat+.06)*rate)
    j=min(i+len(x),len(score))
    line=x[:j-i,None]*volume*np.sqrt([.5-.5*pan,.5+.5*pan])
    score[i:j]+=line
    send[i:j]+=line*wet

def call(at,key,length,bend,pan):
    t=clock(length*beat)
    u=t/t[-1]
    glide=np.sin(np.pi*u)**.7*5.8+bend*(u-.52)+.17*np.sin(18*t)
    phase=np.cumsum(tau*hz(key+glide)/rate)
    voice=.83*np.sin(phase)+.19*np.sin(2*phase+.5*np.sin(t*4))+.12*np.sin(3*phase)
    voice+=.19*air(t,155,770)
    play(at,voice*(np.sin(np.pi*u)**1.6),.22,pan,1.35)

def bamboo(at,key,length,volume,bend=0):
    t=clock(length*beat+.17)
    drift=np.minimum(1,t*3.8)*np.sin(31*t)*.116
    slide=bend*np.clip((t-length*beat*.5)*7.5,0,1)
    phase=np.cumsum(tau*hz(key+drift+slide-1.9*np.exp(-39*t))/rate)
    voice=(np.sin(phase)+.19*np.sin(phase*2+.61)+.33*np.sin(phase*3)+.071*np.sin(5*phase))
    voice+=air(t,1000,7900)*(.104+.36*np.exp(-14*t))
    voice*=env(t,.081,.225)*(.82+.18*np.sin(np.pi*t/t[-1]))
    play(at,voice,volume,-.13,.9)
    play(at+.76,voice,volume*.119,.64,.36)

def string(at,key,volume,pan):
    t=clock(2.98)
    phase=tau*hz(key)*(t+.00029*(1-np.exp(-31*t))+.00008*np.sin(26*t))
    x=0
    for i in range(1,16):
        p=phase*i*np.sqrt(1+.00026*i*i)
        x+=(np.sin(p)+.33*np.sin(p*1.0023))*np.sin(i*.94)*np.exp(-(1.34+.49*i)*t)/i**.71
    x+=.32*air(t,1400,10300)*np.exp(-115*t)
    play(at,x*env(t,.002,.22),volume,pan,.72)

def strings(at,key,length,volume):
    t=clock(beat*length+.44)
    for i,pan in enumerate([-.64,.53]):
        p=tau*hz(key)*t*(1+(-1)**i*.0034)+.08*np.sin(29*t)+.23*np.sin(5.8*t)
        x=sum(np.sin(p*j+rand.uniform(0,3))/j**1.112 for j in range(1,12))
        x*=env(t,.49,.73)*(.54+.46*np.sin(np.pi*t/t[-1]))
        play(at,x,volume,pan,.43)

def thunder(at,level,k=0):
    t=clock(1.75)
    p=tau*([49,79,142][k]*t+2.17*(1-np.exp(-38*t))+.91*(1-np.exp(-131*t)))
    x=np.sin(p)+.61*np.sin(p*1.47)*np.exp(-4*t)+.42*np.sin(p*2.19)*np.exp(-9*t)
    x=x*np.exp(-(3.75+k*2.85)*t)+.92*air(t,250,7100)*np.exp(-74*t)
    play(at,x*env(t,.001,.27),level,[0,-.35,.47][k],.27)

def surf(at,length,level,up=False):
    t=clock(length*beat)
    power=(t/t[-1])**1.7 if up else np.exp(-3.1*t/t[-1])
    for pan in [-.65,.65]:
        x=air(t,210,1950)+.51*air(t,4300,14500)
        play(at,x*power*env(t,.063,.29),level,pan,.82)

lead=[
    [(0,69,2,3),(2.25,74,1.4,0),(4,72,1,0),(5.5,69,1.6,-2)],
    [(0,65,.94,0),(1,67,.55,0),(1.54,69,1.89,0),(4,72,1,2),(5.5,77,1.68,-3)],
    [(0,74,1.6,0),(1.99,72,.5,0),(2.51,69,1.07,0),(4,67,1.7,-2),(6,62,1.7,0)],
    [(0,62,1,0),(1.28,65,.62,0),(2,69,1.59,0),(4,67,1,0),(5.4,65,.61,0),(6.1,62,1.5,0)]]
for r in range(4):
    a=r*32
    call(a,44 if r%2==0 else 49,6.42,-7,.31)
    surf(a,6.4,.062)
    for j,key in enumerate([62,69,74,77,74,69,65,62]):
        string(a+j*.79,key,.17,(-1)**j*.5)
    for key in [50,57,65]:
        strings(a,key,6.1,.063)
    surf(a+5,2.97,.32,True)
    thunder(a+8,.76)
    surf(a+8.5,3.45,.29,True)
    for j,key in enumerate([50,53,57,62,65,69,72,74,77,81,84]):
        string(a+9+j*.237,key,.125,-.63+j*.119)
    for j,(root,steps) in enumerate([(34,[0,7,12,16,19]),(41,[0,7,12,16,19]),(36,[0,7,12,14,19]),(38,[0,7,12,15,19]),(34,[0,7,12,16,19])]):
        s=a+8+4*j
        for key in steps:
            strings(s,root+key,3.94,.068 if j else .045)
        if not j:
            continue
        for u,g,k in [(0,.67,0),(1.48,.33,1),(2.,.43,0),(2.77,.26,2),(3.52,.25,1)]:
            thunder(s+u,g,k)
        for n,i in enumerate([1,2,4,3,2,4,3,4]):
            string(s+n*.5+.018,root+steps[i]+12,.139 if n%2==0 else .091,(-1)**n*.57)
            t=clock(.18)
            play(s+n*.5,air(t,6400,15700)*env(t,.002,.041)*np.exp(-30*t),.065,.27,.33)
    surf(a+12,5,.26)
    for j in range(2):
        for pos,key,length,bend in lead[(2*r+j)%4]:
            bamboo(a+12+8*j+pos,key,length,.208,bend)
    string(a+28,50,.28,-.12)
    string(a+29.5,62,.21,.24)
    call(a+27,48,6,-8,-.23)
for ch in range(2):
    t=clock(5.2)
    impulse=air(t,193,6650)*env(t,.061,.31)*np.exp(-1.46*t)
    impulse*=.68/np.linalg.norm(impulse)
    score[:,ch]+=fftconvolve(send[:,ch],impulse)[:len(score)]
score=np.tanh(score*1.74)*env(np.arange(len(score))/rate,.02,4.75)[:,None]
score*=.949/np.max(np.abs(score))
encoder=lameenc.Encoder()
encoder.set_in_sample_rate(rate)
encoder.set_channels(2)
encoder.set_bit_rate(192)
encoder.set_quality(2)
out=Path(__file__).with_name('soaring.mp3')
out.write_bytes(encoder.encode(np.int16(score*32767).tobytes())+encoder.flush())
print(out,round(len(score)/rate,2),round(20*np.log10(np.sqrt(np.mean(score**2))),1))
