import gzip
import sys
import cv2 as cv
import numpy as np
from scipy.ndimage import maximum_filter1d
from sequence import sequence, folder, smooth, SAMPLES, BPM

N=288
Q=N//4
ZOOM=2
cv.setNumThreads(3)

def axis(v):
    length=max(np.linalg.norm(v),1.e-6)
    return v/length

def perpendicular(v):
    return np.array([-v[1],v[0]])

def flowing_hair(poses):
    # 每段发束继承发根的速度，越靠近发梢惯性越明显。
    crown=poses[:,0,:2].copy()
    crown+=np.array([-.082,-.081])
    chain=np.empty((len(crown),16,2))
    chain[:,0]=crown
    t=np.arange(len(crown))
    for i in range(1,16):
        u=i/15
        lag=smooth(crown,1+2*u)[np.maximum(0,t-round(8*u))]
        drag=(lag-crown)*np.array([.89,.36])
        swing=.115*np.sin(t*.34-4*u)+.076*np.sin(t*.18-2*u)
        x=-.221*(1-np.exp(-5*u))-.173*u+swing*u+drag[:,0]
        y=.01+.94*u**1.28+drag[:,1]
        direction=crown+np.stack([x,y],axis=1)-chain[:,i-1]
        direction/=np.maximum(.001,np.linalg.norm(direction,axis=1,keepdims=True))
        chain[:,i]=chain[:,i-1]+direction*.072
    return smooth(chain,.58)

class Body:
    def __init__(self,scale):
        self.scale=scale*ZOOM
        self.image=np.zeros((N*ZOOM,N*ZOOM,3),np.uint8)

    def point(self,p):
        return tuple(np.int32(np.rint(p[:2]*self.scale)))

    def ball(self,p,x,y,angle,light,z):
        radii=(max(1,round(x*self.scale)),max(1,round(y*self.scale)))
        cv.ellipse(self.image,self.point(p),radii,angle,0,360,(255,int(light),int(z)),-1)

    def cloth(self,outer,inner,light,z):
        nodes=np.vstack([outer,inner[::-1]])
        cv.fillPoly(self.image,[np.int32(np.rint(nodes*self.scale))],(255,int(light),int(z)))

    def bone(self,a,b,widths,light,z):
        # 按骨段长度采样截面，膝盖与小腿、腕部与前臂各有自己的轮廓。
        v=b-a
        t=np.linspace(0.,1.,len(widths))[:,None]
        center=a+t*v
        r=np.array(widths)[:,None]*perpendicular(axis(v))
        self.cloth(center-r,center+r,light,z)
        self.ball(a,widths[0],widths[0],0,light,z)
        self.ball(b,widths[-1],widths[-1],0,light,z)

def frame(raw,tail,scale,t):
    buf=Body(scale)
    root=np.array([N*.5,N*.938])/scale
    p=raw[:,:2]+root
    z=np.int32(np.clip(128+raw[:,2]*66,70,186))
    hip=p[23:25].mean(axis=0)
    chest=p[11:13].mean(axis=0)
    down=axis(hip-chest)
    side=perpendicular(down)
    length=np.linalg.norm(hip-chest)
    face=p[0]
    # 马尾和发冠在肩后，发梢会随转身绕过肩线。
    tail=tail+root
    for i in range(1,len(tail)):
        w=.116*(1-i/len(tail))**.68
        buf.bone(tail[i-1],tail[i],[w+.009,w],77+i*4,92)
    def leg(j):
        a,b,c,d,e=p[23+j:33:2]
        dep=z[25+j]
        light=96 if dep<123 else 141
        buf.bone(a,b,[.141,.145,.137,.121,.108,.089,.077,.075],light,dep)
        buf.bone(b,c,[.076,.078,.09,.087,.071,.055,.047,.045],light+12,z[27+j])
        buf.bone(c,d,[.052,.056],light+39,dep)
        buf.bone(d,e,[.055,.061,.046,.041,.035],light+46,dep)
    def arm(j):
        a,b,c=p[11+j:17:2]
        dep=z[15+j]
        buf.bone(a,b,[.096,.091,.083,.076,.069,.061],135,z[13+j])
        buf.bone(b,c,[.063,.065,.059,.049,.039,.036],158,dep)
        d=axis(p[17+j:23:2].mean(axis=0)-c)
        v=.14*d+.045*axis(c-b)
        buf.bone(c,c+v,[.035,.054,.054,.038,.019],206,dep)
        buf.bone(c+.69*v,c+v*1.29,[.029,.011],186,dep)
        buf.bone(c+.34*v,c+.69*v+.045*perpendicular(d)*(-1 if j else 1),[.023,.012],206,dep)
    for j in np.argsort(z[25:27]):leg(j)
    order=np.argsort(z[13:15]+z[15:17])
    for j in order:
        if z[13+j]+z[15+j]<244:arm(j)
    buf.bone(chest+.035*down,face,[.134,.086,.077,.101],182,133)
    f=np.array([-.071,-.034,.013,.076,.18,.27,.39,.54,.65,.75,.85,.96,1.06])
    widths=np.array([.13,.198,.278,.304,.281,.276,.255,.206,.192,.199,.226,.283,.303])
    turn=np.clip((abs(p[11,0]-p[12,0])-.16)/.31,0,1)
    core=chest+f[:,None]*length*down
    span=widths[:,None]*(.865+.135*turn)*side
    buf.cloth(core-span,core+span,153,137)
    # 半裙随双腿张合和胯线转动，衣摆分层起伏。
    knee=p[25:27].mean(axis=0)
    fold=axis(.7*(knee-hip)+.3*down)
    flare=.125+.15*abs(p[25,0]-p[26,0])
    for i in range(14):
        x=np.linspace(-1,1,15)[i:i+2,None]
        curve=.017*np.sin(8*x+t*.41)+.036*x*np.sin(t*.24)
        hem=hip+(.352+curve)*fold+(.28+flare)*x*side
        top=hip-down*.22+.215*x*side
        seam=hip+.308*x*side
        buf.cloth(np.vstack([top[0],seam[0],hem[0]]),np.vstack([top[1],seam[1],hem[1]]),
                  114+35*np.cos(2.77*i+t*.13),143)
    buf.bone(hip-.233*down-.192*side,hip-.233*down+.192*side,[.022,.022],242,148)
    tilt=-np.degrees(np.arctan2(chest[0]-face[0],chest[1]-face[1]))
    buf.ball(face,.153,.212,tilt,142,149)
    buf.ball(face+[-.021,-.061],.171,.172,tilt,81,133)
    buf.ball(tail[0],.094,.103,tilt,116,113)
    for j in order:
        if z[13+j]+z[15+j]>=244:arm(j)
    matte,luma,depth=cv.split(cv.resize(buf.image,(N,N),interpolation=cv.INTER_AREA))
    edge=cv.GaussianBlur(matte,(5,5),.79)
    mask=np.uint8(edge>115)
    dist=cv.distanceTransform(mask,cv.DIST_L2,5)-cv.distanceTransform(1-mask,cv.DIST_L2,5)
    dist=dist+edge.astype('float32')/255.-2*mask+.5
    field=np.uint8(np.clip(np.rint(40+8*cv.GaussianBlur(dist,(3,3),.56)),0,255))
    guide=cv.addWeighted(edge,.68,luma,.32,0)
    tone=cv.resize(cv.GaussianBlur(luma,(5,5),1.),(Q,Q),interpolation=cv.INTER_AREA)
    depth[matte==0]=128
    volume=cv.resize(cv.GaussianBlur(depth,(7,7),1.75),(Q,Q),interpolation=cv.INTER_AREA)
    mark=np.zeros((6,3),np.float32)
    mark[:2]=raw[15:17]
    mark[2]=raw[0]
    mark[3]=raw[23:25].mean(axis=0)
    mark[4]=raw[29+np.argmax(p[29:33,1])]
    mark[:5,:2]+=root
    mark[:5]*=scale/N
    mark[5]=[0.,0.,1.]
    return field,guide,tone,volume,mark

def bake():
    poses=sequence()
    tails=flowing_hair(poses)
    high=np.maximum(-poses[:,[0,*range(11,23)],1].min(axis=1)+.1,-poses[:,0,1]+.32)
    scale=np.minimum(72.,N*.914/np.maximum(high,smooth(maximum_filter1d(high,35),11)))
    frames=len(poses)
    flow=cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_FAST)
    flow.setFinestScale(1)
    marks=[]
    def get(i):
        return frame(poses[i],tails[i],scale[i],i)
    if 'preview' in sys.argv:
        for name,indices in [('form',np.linspace(0,frames-1,36).astype(int)),('line',np.arange(0,300,10))]:
            views=[]
            for k in indices:
                field,guide,tone,volume,mark=get(k)
                tile=cv.resize(guide,(163,163))
                cv.putText(tile,str(k),(2,11),0,.39,255)
                views.append(tile)
            cv.imwrite(str(folder.parent/'.review'/(name+'-real.jpg')),np.vstack([np.hstack(views[i:i+6]) for i in range(0,len(views),6)]))
        return
    path=folder/'kemusan.bin.gz'
    with gzip.GzipFile(str(path),'wb',compresslevel=6,mtime=0) as output:
        output.write(np.float32([frames,BPM*SAMPLES/60,N,Q,6]).tobytes())
        current=get(0)
        for i in range(frames):
            field,guide,tone,z,marks_i=current
            following=get(i+1) if i+1<frames else current
            delta=cv.resize(flow.calc(guide,following[1],None),(Q,Q),interpolation=cv.INTER_AREA)
            info=np.empty((Q,Q,4),np.uint8)
            info[:,:,:2]=np.uint8(np.clip(np.rint(delta*4+128),0,255))
            info[:,:,2]=tone//8*8
            info[:,:,3]=z//4*4
            info[cv.dilate(cv.resize(field,(Q,Q)),np.ones((3,3),np.uint8))==0]=(128,128,0,128)
            output.write(field.tobytes())
            output.write(info.tobytes())
            marks.append(marks_i)
            current=following
        output.write(np.float32(marks).tobytes())
    print(path,path.stat().st_size)

if __name__=='__main__':bake()
