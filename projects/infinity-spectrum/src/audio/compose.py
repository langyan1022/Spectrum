from pathlib import Path

import lameenc
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

folder = Path(__file__).resolve().parent
rate = 44100
tau = 2 * np.pi

def tspan(seconds):
    return np.arange(round(rate * seconds)) / rate

def hz(note):
    return 440 * 2 ** ((note - 69) / 12)

def tone(t, f, mod=0):
    return np.sin(tau * f * t + mod)

def envelope(t, attack, tail):
    return np.minimum(1, t/attack) * np.minimum(1, (t[-1] - t)/tail)

def create(aura):
    bpm = 82 if aura else 119
    beat = 60 / bpm
    rng = np.random.default_rng(22 if aura else 44)
    bars = 16
    duration = beat * 4 * bars + 3.4
    timeline = tspan(duration)
    mix = np.zeros((len(timeline), 2))
    harmonies = np.zeros_like(mix)
    base = 38 if aura else 33
    changes = ([(0, [9, 14, 16, 21]), (-3, [7, 12, 16, 19]),
                (-5, [7, 11, 14, 18]), (-7, [5, 9, 12, 16])] if aura else
               [(0,[7,12,15,19]), (3,[7,10,15,17]), (-4,[8,12,15,19]), (-2,[5,10,14,17])])

    def put(target, when, samples, pan=0):
        start = round(when*rate)
        length = min(len(target)-start, len(samples))
        if length > 0:
            target[start:start+length] += samples[:length,None] * np.sqrt([.5-pan*.5,.5+pan*.5])

    def hiss(u, freq):
        return sosfilt(butter(2, freq, fs=rate, btype='bandpass',output='sos'),rng.normal(0,1,len(u)))

    def chime(at, note, amp, pan):
        u = tspan(2.8 if aura else 1.38)
        f = hz(note)
        sine = tone(u,f,1.22*np.exp(-12*u)*tone(u,2*f))
        tine = .34*tone(u,f*2.003)*np.exp(-4*u)+.14*tone(u,f*3.99)*np.exp(-7*u)
        sig = (sine+tine+.33*tone(u,f*.999)) * amp * np.exp(-u*(2.4 if aura else 5.2))
        sig *= envelope(u,.012 if aura else .004,.16)
        put(harmonies,at,sig,pan)
        for i in (1,2,3):
            put(harmonies,at+.75*i*beat,sig*(.35**i),pan*(-1)**i)

    for bar in range(bars):
        pos = bar*4*beat
        root, notes = changes[(bar//2)%4]
        lift = bar in [6,7,10,11,12,13,14]
        quiet = bar in [8,9,15]
        if not bar%2:
            u = tspan(8*beat+1.22)
            env = envelope(u,.66,.99)
            for j,step in enumerate(notes):
                f = hz(base + step + 12)
                chord = (tone(u,f,.13*tone(u,3.4))+.54*tone(u,f*1.004)+.18*tone(u,2*f*.998))
                chord += .22*tone(u,3*f)*(.55+.45*tone(u,.21,j))
                put(harmonies,pos,.044*env*chord,(-1)**j*.59)
            ambient = hiss(u, [620,4600]) * (.6+.4*tone(u,.44))
            put(harmonies,pos,ambient*env*.009,-.18)
        pattern = [2,3,1,0,2,1,3,2] if bar%2==0 else [2,0,1,3,2,3,1,0]
        if aura:
            pattern = [1,2,3,1,2,0,2,3] if bar%2==0 else [1,0,2,3,0,1,3,1]
        for i,degree in enumerate(pattern):
            if aura and i in ([1,3,5,6] if quiet else [1,4,6]): continue
            if quiet and i%2: continue
            at = pos + .5*beat*i + (i%2)*.009
            note = base + 24 + notes[degree]
            amp = (.106 if aura else .096)*(.72 if i%2 else 1)
            chime(at,note,amp,.57*np.sin(i*2.04+bar*.13))
            if lift and i in [2,5,7]:
                chime(at+.25*beat,note+12,.032,-.46)
        if not quiet and bar%4 in (1,3):
            chime(pos+beat*1.5,base+36+notes[2],.043,.73)
        bass = [(0,2.4),(2.67,1.2)] if aura else [(.05,.72),(1.0,.42),(1.51,.4),(2.04,.67),(2.78,.48),(3.5,.42)]
        for j,(start,length) in enumerate(bass):
            if quiet and j>0: continue
            u=tspan(length*beat+.014)
            f=hz(base+root+(12 if not aura and j==2 else 0))
            a=tone(u,f,.16*tone(u,f))+.35*tone(u,2*f)+.08*tone(u,3*f)
            if not aura:
                a += .33*np.exp(-u*9.)*tone(u,4*f)
            put(harmonies,pos+beat*start,(.182 if aura else .27)*a*envelope(u,.028,.093)*np.exp(-u*1.18))
        hits = ([0] if bar%2 else [0,2.5]) if aura else ([0,1.5,2.5,3.5] if bar%4==3 else [0,1,2,3])
        if quiet and bar!=8: hits = []
        if bar==8: hits = [0]
        for start in hits:
            u=tspan(.53)
            k=tone(u,49,tau*3.5*(1-np.exp(-u*35)))*np.exp(-u*9.25)
            k+= .084*hiss(u,[1800,8500])*np.exp(-u*102)
            put(mix,pos+beat*start,(.3 if aura else .52)*k*envelope(u,.002,.04))
        if quiet: continue
        for start in ([2] if aura else [1,3]):
            u=tspan(.34)
            snare=hiss(u,[980,8300])*np.exp(-u*(18 if aura else 28))
            body=tone(u,178,1.48*(1-np.exp(-35*u)))*np.exp(-27*u)
            put(mix,pos+beat*start,.17*(snare+.47*body)*envelope(u,.0015,.03),.1)
            put(harmonies,pos+beat*start+.027,snare*.041,-.37)
        for i in range(8):
            if aura and i%2==0: continue
            u=tspan(.21)
            hat=hiss(u,[6700,14500])*np.exp(-u*(26 if i in [3,7] else 68))
            put(mix,pos+beat*.5*i+.009,hat*envelope(u,.002,.027)*(.04 if aura else .078),.45*(-1)**i)
        if bar in [3,7,11]:
            u=tspan(3*beat)
            swell = hiss(u,[1700,7500])*np.linspace(0,1,len(u))**3
            put(harmonies,pos+beat,swell*.04*envelope(u,.13,.05),.29)
    for side in range(2):
        u=tspan(2.87 if aura else 1.68)
        kernel = hiss(u,[220,6200])*np.exp(-(2.08 if aura else 3.4)*u)*envelope(u,.08,.25)
        kernel /= np.linalg.norm(kernel)
        room=fftconvolve(harmonies[:,side],kernel)[:len(mix)]
        mix[:,side]+=(.24 if aura else .128)*room
    duck = 1-(.12 if aura else .31)*np.exp(-10*(timeline%beat))
    mix += harmonies*duck[:,None]
    mix *= envelope(timeline,.024,3.15)[:,None]
    mix = np.tanh(mix*1.93)
    mix *= .89 / np.max(np.abs(mix))
    encoder=lameenc.Encoder()
    encoder.set_bit_rate(160)
    encoder.set_in_sample_rate(rate)
    encoder.set_channels(2)
    encoder.set_quality(2)
    raw=np.int16(mix*32767).tobytes()
    name = 'track2.mp3' if aura else 'track1.mp3'
    (folder/name).write_bytes(encoder.encode(raw)+encoder.flush())
    print(name, 'duration', duration, 'RMS dB', 20*np.log10(np.sqrt((mix**2).mean())))

if __name__ == '__main__':
    create(False)
    create(True)
