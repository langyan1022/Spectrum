from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.interpolate import PchipInterpolator
import lameenc

folder=Path(__file__).resolve().parent
sr=44100
tau=2*np.pi

def seconds(n):
    return np.arange(round(n*sr))/sr

def contour(t,keys):
    return PchipInterpolator(*zip(*keys))(np.clip(t,keys[0][0],keys[-1][0]))

def band(x,lo,hi):
    return sosfilt(butter(3,[lo,hi],fs=sr,output='sos',btype='bandpass'),x)

def rms(x):
    return np.sqrt(np.mean(x*x))

def noise(t,rng,lo,hi):
    y=band(rng.normal(size=t.size),lo,hi)
    return y/rms(y)

def valley(x,rng,tail):
    t=seconds(tail)
    air=noise(t,rng,130,5900)*np.minimum(1,t*13)*np.exp(-t*5.1/tail)
    for delay,level in [(.149,.089),(.314,.061),(.517,.042)]:
        air[int(delay*sr)]+=level*np.linalg.norm(air)
    diffuse=fftconvolve(x,air/np.linalg.norm(air))
    y=np.pad(x,(0,len(air)-1))+.48*diffuse
    return y*np.minimum(1,seconds(len(y)/sr)[::-1]*5)

def dragon(variant,rng):
    # 两组不同步的声带随气息打开，喉腔共鸣从低音滑向长吟，再逐渐收拢。
    t=seconds(3.26)
    pitch=contour(t,[(0,34),(.24,43),(.51,53),(.79,90),(1.06,116),(1.36,108),
                     (1.62,92),(1.86,86),(2.14,69),(2.61,51),(3.26,32)])
    if variant:
        pitch*=contour(t,[(0,.9),(.77,.88),(1.39,1.1),(1.68,1.19),(2.13,1.02),(3.26,.96)])
    air=contour(t,[(0,0),(.14,.08),(.33,.19),(.56,.56),(.78,.98),(1.23,.96),
                   (1.51,.8),(1.84,.63),(2.1,.33),(2.29,.41),(2.83,.084),(3.26,0)])
    jitter=noise(t,rng,3.,18.)
    rough=noise(t,rng,20.,83.)
    chest=contour(t,[(0,.17),(.58,.45),(.9,.93),(1.3,1.),(1.95,.63),(2.59,.24),(3.26,0)])
    voice=np.zeros_like(t)
    for i,ratio in enumerate([1,.493,1.483]):
        hz=ratio*pitch*(1+.019*jitter+.021*rough+.028*noise(t,rng,7,62)+.027*np.sin(30*t+i))
        ph=np.cumsum(hz*tau/sr)
        folds=ph+.27*np.sin(ph*.483)+.054*noise(t,rng,39,250)
        throat=np.zeros_like(t)
        for k in range(1,21):
            f=k*hz
            resonant=.57*np.exp(-((f-212-209*chest)/136)**2)
            resonant+=.39*np.exp(-((f-489-302*chest)/223)**2)
            resonant+=.164*np.exp(-((f-1307)/341)**2)
            throat+=np.sin(k*folds+.21*k*k)*(.85/k+resonant/k**.33)
        voice+=np.tanh(throat*.89)*[.76,.56,.28][i]
    # 气流的宽带起伏和低频胸鸣分别衰减，保留尾音的空间。
    exhale=noise(t,rng,85,365)*.283+noise(t,rng,385,1130)*.111+noise(t,rng,1100,3250)*.041
    exhale*=np.maximum(.12,1+.37*jitter+.19*rough)
    breath=contour(t,[(0,0),(.31,.65),(.54,.34),(1,.97),(1.83,.83),(2.56,.75),(3.26,0)])
    bass=np.sin(np.cumsum(tau/sr*(pitch*.484+7+1.92*jitter)))
    cry=contour(t,[(0,84),(.32,92),(.64,164),(.88,249),(1.21,219),
                  (1.54,214),(1.69,225),(2.21,146),(2.58,131),(3.26,81)])
    cry*=1+.017*jitter+.014*rough+.026*np.sin(28*t)+.046*variant
    call=np.cumsum(cry*tau/sr)
    growl=np.sin(.497*call+.36*np.sin(.243*call))
    tenor=np.sin(call+.46*growl)+.58*np.sin(2*call+.82*growl)+.34*np.sin(3*call+.175*jitter)
    tenor+=.24*np.sin(4*call+.31*rough)+.22*np.sin(6*call+.37*rough)
    ring=np.sin(call*1.501+1.344*growl)+.41*np.sin(call*2.482+.61*growl)
    y=(voice*(1+.142*rough)+.36*bass+.94*tenor*(.41+.49*chest+.17*growl))*air+.28*exhale*breath
    y+=.41*ring*chest*(.59+.41*air)
    return valley(band(np.tanh(y*1.42),34,4330),rng,2.15)

def phoenix(variant,rng):
    # 凤鸣由长音、滑音和两声短促的回旋组成，音高顺着曲调轻颤。
    t=seconds(3.12)
    y=np.zeros_like(t)
    calls=[(0,.268,.43,[890,1330,1856,1664,1536]),(.245,1.39,1.,[950,1510,1664,1548,1479,1483,1360,1182,974,768]),
           (1.537,.30,.52,[1006,1480,1353,1122]),(1.835,.59,.48,[826,1273,1439,1390,1178,956])]
    if variant:
        calls=[(0,.231,.47,[850,1205,1581,1295]),(.245,.326,.54,[977,1439,1353,1278]),
               (.601,1.31,1.,[801,1280,1538,1521,1720,1644,1579,1492,1449,1298,1047,862]),
               (2.012,.437,.41,[958,1398,1230,847])]
    for start,duration,power,notes in calls:
        u=(t-start)/duration
        pitch=contour(u,list(zip(np.linspace(0,1,len(notes)),notes)))
        trill=np.sin(tau*(4.9*t+1.29*t*t)+.48*np.sin(31*t))
        pitch*=1+.008*noise(t,rng,3,42)+(.009+.027*np.clip(u,0,1))*trill
        phase=np.cumsum(tau/sr*pitch)
        other=phase+.17*np.sin(.5*phase)+.08*noise(t,rng,7,95)
        open_vowel=np.sin(phase+.199*np.sin(phase*1.996))
        cry=.47*np.sin(other*2)+.2*np.sin(phase*3+.47*trill)+.092*np.sin(4*other)
        reed=.22*np.sin(np.cumsum(tau/sr*pitch*(1.49+.017*np.sin(10*t))))
        breath=.051*noise(t,rng,1300,6700)+.067*noise(t,rng,550,1520)
        amp=contour(u,[(0,0),(.091,.32),(.302,.97),(.52,.91),(.74,.62),(.936,.18),(1,0)])
        y+=power*amp*(open_vowel+.55*cry+.61*reed+breath)*(.83+.21*trill+.075*np.sin(127*t))
    return valley(band(y,390,6900),rng,2.46)

def write(name,sound):
    # 归一化到相同的短时响度，播放器按飞行距离和编曲调整混音电平。
    blocks=[rms(sound[i:i+sr//4]) for i in range(0,len(sound),sr//8)]
    sound*=.215/max(blocks)
    sound=np.tanh(sound)
    encoder=lameenc.Encoder()
    encoder.set_in_sample_rate(sr)
    encoder.set_channels(1)
    encoder.set_bit_rate(160)
    encoder.set_quality(2)
    (folder/name).write_bytes(encoder.encode(np.int16(sound*32767).tobytes())+encoder.flush())
    print(name,round(len(sound)/sr,2),round(20*np.log10(rms(sound)),1))

if __name__=='__main__':
    for species,call in [('dragon',dragon),('phoenix',phoenix)]:
        for index in range(2):
            write(f'{species}-{index}.mp3',call(index,np.random.default_rng(3157+index)))
