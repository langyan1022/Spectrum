from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.interpolate import PchipInterpolator

SAMPLES=10
BPM=134
BEATS=134
folder=Path(__file__).resolve().parent

def smooth(a,s):
    return gaussian_filter1d(a,s,axis=0,mode='nearest')

def norm(a):
    return np.maximum(.001,np.linalg.norm(a,axis=-1,keepdims=True))

def normalise(points):
    # 先用每位舞者本人的脊柱长度换算单位，再按同一套身体比例投影。
    p=points[:,:,:3].astype(float)
    time=np.arange(len(p))
    for j in [0,*range(11,33)]:
        good=points[:,j,3]>.3
        if good.sum()>=3:
            for v in p[:,j].T:v[:]=np.interp(time,time[good],v[good])
    p=smooth(.74*p+.26*median_filter(p,(3,1,1)),.95 if len(p)>120 else .64)
    middle=p[:,23:25].mean(axis=1)
    spine=p[:,11:13].mean(axis=1)-middle
    size=smooth(norm(spine[:,:2]),len(p)*.064)
    p=(p-middle[:,None,:])/size[:,None,:]
    p[:,:,2]=np.tanh(-p[:,:,2]*1.2)*.7
    p[:,11:13,:2]=p[:,11:13,:2].mean(axis=1,keepdims=True)*.16+p[:,11:13,:2]*.84
    p[:,23:25,0]*=.91
    p[:,25:,1]*=1.12
    p[:,25:,0]*=1.04
    # 横向移动保留身体摆动，过滤跟拍镜头的平移。
    dx=middle[:,0]-smooth(middle[:,0],len(p)*.19)
    p[:,1,0]=.40*np.tanh(2.45*dx/size[:,0])
    p[:,1,1:]=0
    return p

def sample(src,t,mirror):
    p=PchipInterpolator(np.arange(len(src)),src,axis=0)(t)
    if mirror:
        p[:,:,0]*=-1
        for i in range(11,33,2):p[:,[i,i+1]]=p[:,[i+1,i]]
    return p

def sequence():
    clips={name:normalise(data) for name,data in np.load(folder/'steps.npz').items()}
    # 每句依次为拍数、上下身的采样来源、朝向。连续原舞使用同一条时间轴。
    score=[
        (12,'walk','walk',False),
        (12,'swing','swing',False),
        (12,'step','step',False),
        (20,'lead','lead',False),
        (8,'wrists','counter',True),
        (12,'wave','step',True),
        (12,'counter','counter',False),
        (8,'lift','swing',True),
        (12,'step','cross',False),
        (12,'swing','step',True),
        (8,'turn','turn',True),
        (6,'salute','finish',False)
    ]
    assert sum(b for b,*_ in score)==BEATS
    # 四组动作的换脚与提腕时刻。拍点之间采用单调插值，原有的发力速度得以保留。
    anchors={
        'lead':[0,10,23,37,51,65,78,92,106,121,138,151,164,178,192,205,218,232,243,253,263],
        'swing':[0,4,7,11,15,20,24,28,32,36,40,44,47],
        'walk':[0,6,11,16,21,26,31,36,42,47,54,61,67],
        'step':[0,6,12,18,25,31,37,43,48,54,60,66,71]}
    ranges={'lift':('lead',42,150),'cross':('lead',0,158),'turn':('lead',139,246),
            'salute':('lead',211,263),'finish':('lead',214,263)}
    def take(label,fraction,mirror):
        key,start,end=ranges.get(label,(label,0,None))
        clip=clips[key]
        f=anchors.get(label,[start,len(clip)-1 if end is None else end])
        t=PchipInterpolator(np.linspace(0,1,len(f)),f)(fraction)
        return sample(clip,t,mirror)

    n=BEATS*SAMPLES+2
    t=np.arange(n)/SAMPLES
    out=np.zeros((n,33,3))
    start=0
    for beats,arms,feet,mirror in score:
        f=np.clip((t-start)/beats,0,1)
        p=take(feet,f,mirror)
        if arms!=feet:
            q=take(arms,f,mirror)
            # 胯与双膝跟随步子，胸廓带动锁骨与手，保留本人的屈肘和转腕轨迹。
            compensation=.38*(p[:,11:13].mean(axis=1)-q[:,11:13].mean(axis=1))
            p[:,11:23]=q[:,11:23]+compensation[:,None,:]
            p[:,0]=q[:,0]+compensation
        if start:
            k=np.clip((t-start+.52)/1.04,0,1)[:,None,None]
            k=k*k*(3-2*k)
            out+=(p-out)*k
        else:out[:]=p
        start+=beats
    out=smooth(out,.67)
    # 用每条肢体的投影长度和朝向约束关节，保留朝观察者伸手时的透视缩短。
    for root,joint,length in [(11,13,.528),(12,14,.528),(13,15,.456),(14,16,.456),
                              (23,25,.84),(24,26,.84),(25,27,.851),(26,28,.851)]:
        d=out[:,joint]-out[:,root]
        r=norm(d[:,:2])
        target=np.minimum(1.09*length,r*.79+.21*length)
        delta=d*(target/np.maximum(r,.062)-1.)
        indices=[joint]
        if joint in (13,14):indices.append(joint+2)
        if joint<=16:indices+=list(range(17+(joint+1)%2,23,2))
        if joint in (25,26):indices.append(joint+2)
        if joint>=25:indices.extend([29+(joint+1)%2,31+(joint+1)%2])
        out[:,indices]+=delta[:,None,:]
    chest=out[:,11:13].mean(axis=1)
    neck=out[:,0]-chest
    neck[:,1]=np.clip(neck[:,1],-.412,-.206)
    neck[:,0]=np.clip(neck[:,0],-.29,.29)
    out[:,0]=chest+smooth(neck,1.08)
    for j in (0,1):
        wrist=out[:,15+j]
        for hand in (17,19,21):
            v=out[:,hand+j]-wrist
            out[:,hand+j]=wrist+v*np.minimum(1.,.218/norm(v[:,:2]))
        ankle=out[:,27+j]
        v=out[:,31+j]-ankle
        v[:,0]=np.clip(v[:,0],-.297,.297)
        v[:,1]=np.clip(v[:,1],.055,.213)
        out[:,31+j]=ankle+v
        out[:,29+j]=ankle+np.stack([-.21*v[:,0],np.full(n,.09),.13*v[:,2]],axis=1)
    floor=smooth(out[:,29:33,1].max(axis=1),.70)
    out[:,:,0]+=smooth(out[:,1,0].copy(),1.25)[:,None]
    out[:,:,1]-=floor[:,None]
    return smooth(out,.64)
