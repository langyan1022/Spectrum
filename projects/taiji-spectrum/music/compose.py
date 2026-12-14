from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import lameenc

rate = 44100
beat = 60 / 88
rng = np.random.default_rng(64)
tau = np.pi * 2

def clock(seconds):
    return np.arange(round(seconds * rate)) / rate

def envelope(t, attack, release):
    return np.minimum(1, t / attack) * np.minimum(1, (t[-1] - t) / release)

def freq(p):
    return 440 * 2 ** ((p - 69) / 12)

def noise(t, lo, hi):
    filt = butter(2, [lo, hi], fs=rate, btype="bandpass", output="sos")
    return sosfilt(filt, rng.standard_normal(len(t)))

duration = clock(beat * 96 + 6)
track = np.zeros((len(duration), 2))
reverb = np.zeros_like(track)

def play(at, notes, pan=0, wet=.4):
    start = int((at * beat + .07) * rate)
    size = min(len(notes), len(duration) - start)
    stereo = notes[:size, None] * np.sqrt([.5-pan*.5, .5+pan*.5])
    track[start:start+size] += stereo
    reverb[start:start+size] += stereo * wet

def chime(at, key, amp, pan):
    t = clock(5)
    f = freq(key)
    y = 0
    for partial, gain in [(1,1), (1.504,.28), (2.002,.67), (2.991,.17), (3.96,.26), (5.12,.23), (7.3,.18), (9.57,.1)]:
        phase = tau * f * t * partial
        y += gain * (np.sin(phase) + .47 * np.sin(phase*1.0024)) * np.exp(-t*(.43+.11*partial**1.5))
    y += .26 * noise(t, 1200, 8100) * np.exp(-92*t)
    play(at, y * envelope(t,.008,.5)*amp, pan,.95)

def qin(at, key, amp, pan, shift=0):
    t = clock(2.8)
    glide = np.clip((t-.126)/.26, 0, 1)
    bend = shift*(glide*glide*(3-2*glide)) + .065*np.sin(30*t)*glide
    phase = np.cumsum(tau*freq(key+bend+.11*np.exp(-t*57))/rate)
    y = np.zeros_like(t)
    for n in range(1,15):
        p = phase*n*np.sqrt(1+.00013*n*n)
        y += np.sin(n*.89)*np.exp(-(1.39+n*.55)*t)*(np.sin(p)+.4*np.sin(p*1.002))/n**.93
    y += .14 * noise(t, 900, 8700) * np.exp(-80*t)
    y *= envelope(t,.0018,.17)*amp
    play(at,y,pan,.77)
    play(at+.76,y*.19,-pan,.96)

def drum(at, amp, tone=0):
    t = clock(1.8)
    f = [54,92,147][tone]
    phase = tau * (f*t + 2.1*(1-np.exp(-33*t)) + .59*(1-np.exp(-166*t)))
    y = np.sin(phase) + .7 * np.sin(1.588*phase)*np.exp(-3*t) + .21 * np.sin(2.44*phase)*np.exp(-5*t)
    y *= np.exp(-(4+tone*3)*t)
    y += .72 * noise(t,380,6500) * np.exp(-86*t)
    play(at, amp*y*envelope(t,.001,.15), [0,-.3,.48][tone],.29)

def breath(at, root, chords):
    t = clock(beat*8+2.4)
    for i,p in enumerate(chords):
        ph = tau * freq(root+p)*t
        y = np.sin(ph)+.45*np.sin(ph*1.004)+.33*np.cos(ph*.996)+.14*np.sin(ph*2)
        play(at, .058*y*envelope(t,1.1,2.4),(-1)**i*.54,.61)
    if at%16==0:
        t = clock(3.3)
        play(at,.075*noise(t,350,6500)*envelope(t,.33,2.6)*np.exp(-1.01*t),.41,.96)

melody = [
    [(0,62,0),(1.5,69,0),(2,72,2),(3.5,69,0),(4,67,-2),(5.5,62,0),(6,57,0),(6.75,60,2)],
    [(0,65,0),(1,67,2),(1.75,72,0),(2,74,0),(3,77,-3),(4.5,72,0),(5,69,0),(6,67,-2),(7.5,60,0)],
    [(0,67,2),(.75,72,0),(1,74,0),(2,79,-2),(3,74,0),(4,72,2),(5,67,0),(5.5,69,0),(6,62,0),(7,65,0)],
    [(0,60,2),(.75,65,0),(1.5,67,0),(2,69,0),(3,72,2),(4,69,0),(4.5,67,0),(5,65,0),(6,62,0)]
]
for phrase in range(12):
    at = phrase*8
    key = (38,34,36,38)[phrase%4]
    breath(at,key,[0,12,19,27] if key==38 else [0,12,19,26])
    chime(at,key+24,.127,-.18)
    chime(at+4.5,key+31,.056,.62)
    drum(at,.61)
    if phrase not in (0,6,11):
        for pos,power,voice in [(1.5,.31,1),(2,.43,0),(3.25,.28,2),(4,.55,0),(5.5,.27,1),(6,.35,0),(7.5,.27,2)]:
            drum(at+pos,power,voice)
        for i,pitch in enumerate([0,7,12,14,19,12,14,7]*2):
            qin(at+.5*i+.02,key+pitch,.126 if i%2==0 else .074,(-1)**i*.48)
    if phrase in (3,5,8,9,10):
        for i,pitch in enumerate([57,60,62,65,67,69,72,74,77,79]):
            qin(at+6.92+i*.093,pitch,.099,.74-.16*i)
    for pos,pitch,shift in melody[phrase%4]:
        if phrase==11 and pos>4:
            continue
        qin(at+pos,pitch if phrase!=6 else pitch+12,.228,.16,shift)
        if phrase in (2,5,8,10) and pos%2==0:
            chime(at+pos+.036,pitch+12,.047,-.59)
chime(94,50,.17,.1)
qin(94,50,.29,0)
for channel in range(2):
    t = clock(4.6)
    ir = noise(t,140,6400)*np.exp(-t*1.57)*envelope(t,.064,.31)
    ir *= .83/np.linalg.norm(ir)
    track[:,channel] += fftconvolve(reverb[:,channel],ir)[:len(track)]
track = np.tanh(track*1.61) * envelope(duration,.05,4)[:,None]
track *= .93/np.max(np.abs(track))
encoder = lameenc.Encoder()
encoder.set_in_sample_rate(rate)
encoder.set_bit_rate(192)
encoder.set_channels(2)
encoder.set_quality(2)
out = Path(__file__).with_name('inception.mp3')
out.write_bytes(encoder.encode(np.int16(track*32767).tobytes()) + encoder.flush())
print(out,round(duration[-1],2),'s',round(20*np.log10(np.sqrt(np.mean(track**2))),1),'dB RMS')
