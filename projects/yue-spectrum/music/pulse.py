from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import lameenc

rate=44100
beat=60/134
tau=2*np.pi
rng=np.random.default_rng(318)
mix=np.zeros((round((128*beat+2.6)*rate),2))
send=np.zeros_like(mix)

def clock(seconds):
    return np.arange(round(seconds*rate))/rate

def hz(note):
    return 440*2**((note-69)/12)

def noise(t,lo,hi):
    return sosfilt(butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos'),rng.normal(size=len(t)))

def play(pos,x,volume,pan=0,wet=0):
    i=int((.06+beat*pos)*rate)
    j=min(i+len(x),len(mix))
    signal=x[:j-i,None]*volume*np.sqrt([.5-.5*pan,.5+.5*pan])
    mix[i:j]+=signal
    send[i:j]+=wet*signal

def kick(pos,level):
    t=clock(.37)
    p=tau*(49*t+2.07*(1-np.exp(-47*t))+.45*(1-np.exp(-280*t)))
    drum=np.tanh(1.62*np.sin(p))*np.exp(-8.9*t)
    drum+=.37*noise(t,1780,5900)*np.exp(-180*t)
    play(pos,drum*np.clip((.37-t)*16,0,1),level)

def clap(pos):
    t=clock(.29)
    layer=noise(t,1050,10600)
    pop=sum(np.where(t>d,np.exp(-65*(t-d)),0) for d in [0,.01,.022])
    x=layer*(pop+.36*np.exp(-15*t))+.89*np.sin(197*tau*t)*np.exp(-27*t)
    play(pos,x,.27,.084,.32)

def bell(pos,note,gain,pan,hold=.57):
    t=clock(1.24)
    p=hz(note)*tau*t
    x=np.sin(p+.56*np.sin(2*p)*np.exp(-21*t))
    x+=.46*np.sin(2.003*p)+.23*np.sin(3.017*p)+.11*np.sin(5.02*p)
    x*=np.exp(-4.3*t/hold)*np.minimum(t*370,1)
    play(pos,x,gain,pan,.62)
    play(pos+.749,x,gain*.28,-pan,.33)

def sub(pos,note):
    t=clock(.42*beat)
    p=tau*hz(note)*(t+.00057*(1-np.exp(-84*t)))
    x=np.tanh(1.34*np.sin(p)+.44*np.sin(2*p)+.25*np.sin(4*p))
    play(pos,x*np.minimum(t*112,1)*np.minimum((t[-1]-t)*37,1),.351)

def wash(pos,notes,swell):
    t=clock(4.17*beat)
    for channel in [-1,1]:
        p=sum(np.sin(hz(note)*tau*t*(1+channel*.0012)+.19*np.sin(13*t)) for note in notes)
        low=.33+.67*np.sin(np.pi*(t/beat%1))**2
        x=p*low*np.minimum(7*t,1)*np.minimum(6*(t[-1]-t),1)
        play(pos,x,.078,channel*.76,.47)
        if swell:
            play(pos,noise(t,222,12800)*(t/t[-1])**3*np.minimum(10*(t[-1]-t),1),.171,channel*.88,.54)

motif=[
    [76,79,81,None,79,76,74,None],
    [72,None,76,74,None,72,69,67],
    [69,72,76,None,81,79,None,76],
    [74,None,67,69,72,74,76,None],
]
for bar in range(32):
    pos=4*bar
    key,chord=[(33,[57,60,64]),(29,[53,57,60]),(36,[55,60,64]),(31,[55,59,62])][bar%4]
    bridge=16<=bar<20
    wash(pos,chord,bar in [7,15,19,23,30])
    for j in range(4):
        if not bridge and (bar!=31 or j<2):
            kick(pos+j,.941 if j==0 else .844)
            if j in [1,3]:
                clap(pos+j+.008)
            if bar%8==7 and j==3:
                kick(pos+j+.494,.54)
            sub(pos+j+.464,key+(12 if j==3 and bar%2 else 0))
            if j==2:
                bell(pos+j+.252,key+36,.091,-.33)
        if not bridge:
            for n in range(4):
                t=clock(.165)
                hat=noise(t,7000,15900)*np.exp(-(24 if n==2 else 81)*t)
                play(pos+j+n/4,hat,[.064,.041,.176,.052][n],.45*(-1)**(j+n),.083)
    for j,note in enumerate(motif[bar%4]):
        if note is not None:
            if bridge:
                if j%2==0:
                    bell(pos+j*.5,note-12,.239,.35,1.02)
            else:
                bell(pos+j*.5,note,.225 if j%2==0 else .163,.36*(-1)**j)
                if bar>=8:
                    bell(pos+j*.5,note-12,.146,-.36*(-1)**j)
    if bar%8==3 or bar in [7,23]:
        for j,key in enumerate([69,72,74,76,79,81,84,86]):
            bell(pos+2+j*.25,key,.093,.64-j*.18,.31)

for ch in range(2):
    t=clock(2.7)
    impulse=noise(t,343,8120)*np.minimum(t*35,1)*np.exp(-2.62*t)
    impulse*=.52/np.linalg.norm(impulse)
    mix[:,ch]+=fftconvolve(send[:,ch],impulse)[:len(mix)]
mix=np.tanh(mix*1.29)*np.minimum(1,(len(mix)-np.arange(len(mix)))/(2.78*rate))[:,None]
mix*=.953/np.max(np.abs(mix))
encoder=lameenc.Encoder()
encoder.set_in_sample_rate(rate)
encoder.set_channels(2)
encoder.set_bit_rate(192)
encoder.set_quality(2)
out=Path(__file__).with_name('pulse.mp3')
out.write_bytes(encoder.encode(np.int16(mix*32767).tobytes())+encoder.flush())
print(out,round(len(mix)/rate,2),round(20*np.log10(np.sqrt(np.mean(mix**2))),1))
