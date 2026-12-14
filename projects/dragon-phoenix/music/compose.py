from pathlib import Path
import numpy as np
from scipy.signal import sosfilt, butter, fftconvolve
import lameenc

folder = Path(__file__).resolve().parent
sr = 44100
tau = 2*np.pi

def time(seconds):
    return np.arange(round(seconds*sr))/sr

def freq(note):
    return 440*2**((note-69)/12)

def edge(t, attack=.003, release=.06):
    return np.minimum(1,t/attack)*np.minimum(1,(t[-1]-t)/release)

def filter_band(y,lo,hi):
    return sosfilt(butter(2,[lo,hi],fs=sr,output='sos',btype='bandpass'),y)

def compose(storm):
    rng=np.random.default_rng(218 if storm else 51)
    beat=60/(102 if storm else 77)
    total=time(80*beat+4)
    dry=np.zeros((len(total),2))
    hall=np.zeros_like(dry)
    key=38 if storm else 40

    def add(at,sig,pan=0,wet=.56):
        i=int(sr*at*beat)
        n=min(len(dry)-i,len(sig))
        v=sig[:n,None]*np.sqrt([.5-.5*pan,.5+.5*pan])
        dry[i:i+n]+=v
        hall[i:i+n]+=v*wet

    def drum(at,power,small=False):
        t=time(1.52)
        f=freq(key)*(1.85 if small else .795)
        ph=tau*(f*t+2.15*(1-np.exp(-34*t))+.82*(1-np.exp(-110*t)))
        skin=np.sin(ph)*np.exp(-4.3*t)+.57*np.sin(ph*1.62)*np.exp(-7*t)+.35*np.sin(ph*2.19)*np.exp(-12*t)
        stick=filter_band(rng.normal(size=t.size),570,6100)*np.exp(-95*t)
        add(at,power*edge(t,.001)*(.53*skin+.25*stick),.42 if small else -.07,.19)

    def silk(at,note,power,pan,bend=False):
        t=time(3.15)
        f=freq(note)
        mod=.022*(t>.21)*np.minimum(1,np.maximum(0,t-.21)*8)*np.exp(-3*(t-.21)) if bend else 0
        ph=tau*np.cumsum(f*(1+mod+.008*np.exp(-48*t)+.0014*np.sin(tau*4.9*t)))/sr
        p=np.zeros_like(t)
        for j in range(1,16):
            weight=np.sin(.23*np.pi*j)/(j**1.07)
            angle=ph*j*np.sqrt(1+.000088*j*j)
            p+=weight*np.exp(-t*(1.33+.51*j))*(np.sin(angle)+.46*np.sin(angle*1.002))
        p+=.065*filter_band(rng.normal(size=t.size),2200,9100)*np.exp(-70*t)
        p*=power*edge(t,.0015,.18)
        add(at,p,pan,.62)
        add(at+.75,p*.18,-pan,.78)
        add(at+1.5,p*.065,pan,.86)

    def wind(at,note,length,amp):
        t=time(beat*length+.18)
        pitch=freq(note)*(1-.055*np.exp(-23*t)+.0046*np.sin(tau*t*5.14)*np.minimum(t*2,1))
        ph=np.cumsum(pitch*tau/sr)
        air=filter_band(rng.normal(size=t.size),2100,5500)
        tone=np.sin(ph+.13*np.sin(ph*2))+.18*np.sin(2*ph)+.078*np.sin(3*ph)+.048*air
        add(at,amp*tone*edge(t,.115,.21)*(.87+.13*np.cos(tau*t*1.3)),.24,.92)

    scale=[0,3,5,7,10,12,15,17,19,22,24,27,29,31,34,36,39]
    progressions=[(0,[0,7,12,15,19]),(10,[0,7,12,17]),(5,[0,7,14,19]),(7,[0,5,10,15])]
    motifs=[[7,8,9,8,7,5,4,5],[5,7,8,10,9,8,7,5],[6,7,9,10,11,10,9,7],[8,7,5,4,5,3,4,5]]
    for bar in range(20):
        pos=bar*4
        k=(bar//2)%4
        root,steps=progressions[k]
        r=key+root-(12 if root>=9 else 0)
        loud=bar in (3,6,7,12,13,14,15,16,17)
        sparse=bar in (8,9,18,19)
        if bar%2==0:
            t=time(8*beat+1.62)
            for j,note in enumerate(steps):
                f=freq(r+note)
                ph=tau*t*f+.18*np.sin(tau*t*.17+j)
                pad=np.sin(ph)+.54*np.sin(ph*1.0041)+.33*np.sin(ph*.997)+.25*np.sin(2*ph)+.12*np.sin(3*ph)
                add(pos,.059*edge(t,.76,1.62)*pad,(-1)**j*.45,.46)
            t=time(3.5)
            gong=sum(np.sin(tau*t*freq(r+12)*k1)*np.exp(-t*(.46+.21*k1))/(k1**.67) for k1 in [1,1.51,2.04,2.81,4.32,6.15])
            add(pos,.083*gong*edge(t,.018,.2),-.17,.91)
        if not sparse or bar==8:
            drum(pos,.87 if storm else .59)
            if bar>0 and (storm or loud):
                drum(pos+1.5,.53,True)
                drum(pos+2,.78)
                drum(pos+3.25,.39,True)
                if loud: drum(pos+3.5,.45,True)
        notes=motifs[bar%4]
        for j,degree in enumerate(notes):
            if j%2 and (sparse or not storm and j in (1,5)): continue
            if bar==19 and j>1: continue
            if bar==19: degree=5
            silk(pos+j*.5+(j%2)*.016,key+scale[degree],.163 if j%2==0 else .099,(-1)**j*.47,j in (0,6))
        if bar in (3,7,11,15):
            for j in range(9): silk(pos+3.04+.091*j,key+scale[5+j],.052,.52-j*.12)
        if bar in (1,5,9,13,17):
            tune=[(0,8,1.54),(1.5,9,.51),(2,10,1.38),(3.5,9,.56),(4,8,.88),(5,7,.84),(6,5,1.87)]
            for off,degree,dur in tune: wind(pos+off,key+scale[degree]+(12 if not storm else 0),dur,.082)
        if bar in (0,4,8,12,16):
            t=time(4*beat)
            rush=filter_band(rng.normal(size=len(t)),290,4300)
            add(pos,.041*edge(t,.36,1.3)*rush*np.exp(-1.2*t),-.46,.88)

    for i in range(2):
        t=time(3.6)
        ir=filter_band(rng.normal(size=t.size),170,6800)*np.exp(-1.81*t)*edge(t,.041,.16)
        ir*=.89/np.linalg.norm(ir)
        dry[:,i]+=fftconvolve(hall[:,i],ir)[:len(dry)]
    dry*=edge(total,.021,3.53)[:,None]
    dry=np.tanh(dry*1.79)
    dry*=.89/np.max(np.abs(dry))
    encoder=lameenc.Encoder()
    encoder.set_in_sample_rate(sr)
    encoder.set_bit_rate(192)
    encoder.set_channels(2)
    encoder.set_quality(2)
    filename=folder/('thunder.mp3' if storm else 'mist.mp3')
    filename.write_bytes(encoder.encode(np.int16(dry*32767).tobytes())+encoder.flush())
    print(filename.name,total[-1],20*np.log10(np.sqrt(np.mean(dry**2))))

if __name__=='__main__':
    compose(True)
    compose(False)
