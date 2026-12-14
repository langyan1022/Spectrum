from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import lameenc

rate=44100
beat=60/100
tau=2*np.pi
rand=np.random.default_rng(71302)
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

def chime(at,key,level,pan):
    t=clock(2.7)
    phase=hz(key)*tau*t
    color=sum(np.sin(phase*k)*np.exp(-(1.3+.57*k)*t)/k for k in (1,2.014,2.733,4.507))
    play(at,color*env(t,.006,.37),level,pan,1.2)

def jingles(at,level,pan):
    t=clock(.245)
    j=air(t,6230,13600)
    for key in [2940,4317,7305,9130]:
        j+=.27*np.sin(t*tau*key)
    play(at,j*np.exp(-19*t)*env(t,.008,.081),level,pan,.49)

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
    [(0,76,1.16,-2),(1.49,72,.45,0),(2,74,.72,0),(3.04,69,.76,0),(4,67,2.6,2),(7,64,.8,0)],
    [(0,67,.78,2),(1,69,1.35,0),(2.5,72,.66,0),(3.53,76,.47,0),(4,74,1.42,-2),(6,69,1.61,0)],
    [(0,79,1.54,0),(1.56,76,.385,0),(2.03,74,.79,-2),(3,69,.57,0),(4,72,1.58,2),(6.1,76,.98,0)],
    [(0,74,.64,0),(.82,72,.59,0),(1.51,69,1,0),(3,67,.64,0),(4,64,1.3,0),(5.52,62,.47,0),(6.,60,1.72,0)]]
for r in range(4):
    a=r*32
    for j,(root,steps) in enumerate([(45,[0,7,12,15,19]),(41,[0,7,12,16,19]),(36,[0,7,12,16,19]),(43,[0,7,12,14,19]),
                                     (41,[0,7,12,16,19]),(40,[0,7,12,15,19]),(43,[0,7,12,14,19]),(45,[0,7,12,15,19])]):
        s=a+j*4
        force=[.34,.51,.91,.85,1.,1.,.77,.51][j]
        if r==2:
            force*=.69
        if r==3 and j>=6:
            force=.18
        for k in steps[:4]:
            strings(s,root+k,3.86,.041+.047*force)
        chime(s,root+31,.117+.045*force,.41)
        for n,i in enumerate(([0,2,3,4,1,2,4,3],[0,1,4,3,2,1,3,4])[(r+j)%2]):
            if j==7 and n>3:
                break
            string(s+n*.5+.018,root+steps[i]+12,.118 if n%2 else .195,-.59 if n%2 else .48)
            jingles(s+n*.5+.018,.068*force*(.78 if n%2==0 else 1),(-1)**n*.53)
        for u,g,k in [(0,.65,0),(1,.31,2),(1.48,.23,1),(2.,.47,0),(2.76,.28,1),(3.01,.34,2),(3.49,.23,1)]:
            if j==0 and r==0 and u>0 or j==7 and u>1:
                continue
            thunder(s+u,g*force,k)
    for j in range(4):
        for pos,key,length,bend in lead[(j+r)%4]:
            if j==0 and r==0:
                string(a+pos,key,.183,-.18)
            else:
                bamboo(a+8*j+pos,key-12*(r==2),length,.162 if j<2 else .192,bend)
    for mark in [8,16,24]:
        surf(a+mark-1.91,1.92,.181,True)
        for j,key in enumerate([52,55,57,60,64,67,69,72,76,79,81]):
            string(a+mark-1.32+j*.123,key,.093,-.67+j*.122)
    chime(a+30,76,.148,-.52)
    if r==3:
        string(a+30,45,.27,.13)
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
out=Path(__file__).with_name('moonlight.mp3')
out.write_bytes(encoder.encode(np.int16(score*32767).tobytes())+encoder.flush())
print(out,round(len(score)/rate,2),round(20*np.log10(np.sqrt(np.mean(score**2))),1))
