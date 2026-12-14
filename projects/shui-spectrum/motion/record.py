import gzip
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter, maximum_filter1d

dest=Path(__file__).resolve().parent
project=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(project/'motion'))
from bake import N,Q,distance,landmarks,measurements,tailoring,dress_points

cache=project/'.review'
clips={'sleeve':('39895464',155,879,824),'skirt':('43210',1,275,691),
       'cross':('51314',0,254,858),'bounce':('51304',10,502,762),
       'fan':('50887',3,620,814),'spin':('43219',4,442,555),'leap':('956',42,480,516),
       'street':('51323',0,618,739),'studio':('studio',0,683,626)}

def smooth(data,width):
    return gaussian_filter1d(data,width,axis=0,mode='nearest')

def clean(a):
    # 街舞背景上的人物涂鸦不参加轮廓计算。
    _,labels,stats,_=cv.connectedComponentsWithStats(np.uint8(a>88),8)
    main=1+np.argmax(stats[1:,4])
    return cv.bitwise_and(a,cv.dilate(np.uint8(labels==main)*255,np.ones((7,7),np.uint8)))

def mask(name,a,frame):
    if name=='fan':return a
    if name=='sleeve':
        # 轻纱透光，依据原片的绛红色和前景连通性找回半透明的袖缘。
        h,s,v=cv.split(cv.cvtColor(frame,cv.COLOR_BGR2HSV))
        silk=(h>160)&(h<180)&(s>85)&(v>50)&(frame[:,:,0].astype(float)>frame[:,:,1]+6.)
        silk=cv.morphologyEx(cv.medianBlur(np.uint8(silk)*255,5),cv.MORPH_CLOSE,
                             cv.getStructuringElement(cv.MORPH_ELLIPSE,(13,13)))
        a=cv.max(a,silk)
    return clean(a)

def stage(boxes,side):
    # 保留画面内的横移和脚步起伏，缓慢跟随镜头，不随每次举手缩放。
    x,y,w,h=np.array(boxes,dtype=np.float32).T
    center=smooth(x+w*.5,23)
    extent=np.maximum(h*1.07,w*1.06)
    side=np.maximum(np.maximum(side,extent),smooth(maximum_filter1d(extent,41),16))
    center=np.clip(center,x+w-.477*side,x+.477*side)
    bottom=y+h
    ground=smooth(median_filter(bottom,11),3.2)
    ground=np.maximum(bottom-2.,ground)
    m=np.zeros((len(boxes),2,3),np.float32)
    m[:,0,0]=m[:,1,1]=N/side
    m[:,0,2]=N*(.5-center/side)
    m[:,1,2]=N*(.959-ground/side)
    return m,center,side

def depth(points):
    # 将可见关节的前后距离扩散到邻近衣料。它只影响粒子纵深。
    y,x=np.mgrid[:Q,:Q].astype('float32')+.5
    values=0.
    weights=.00002
    for px,py,pz in points:
        w=1/(1+((x-px*Q)**2+(y-py*Q)**2)/41.)**2
        weights+=w
        values+=w*pz
    return np.uint8(np.clip(np.rint(values/weights*255+128),0,255))

def prepare(key):
    item,start,end,side=clips[key]
    folder=cache/item
    meta=np.load(folder/'data.npz')
    seq=range(start,end)
    w,h=int(meta['w']),int(meta['h'])
    if key=='sleeve':
        cap=cv.VideoCapture(str(cache/f'source-{item}.mp4'))
        cap.set(cv.CAP_PROP_POS_FRAMES,start)
    boxes=[]
    temp=dest.parent/'.review'/key
    temp.mkdir(exist_ok=True)
    for i in seq:
        a,g=np.hsplit(cv.imread(str(folder/f'{i}.png'),0),2)
        frame=None
        if key=='sleeve':
            ok,rgb=cap.read()
            assert ok
            frame=cv.resize(rgb,(w,h),interpolation=cv.INTER_AREA)
        a=mask(key,a,frame)
        box=cv.boundingRect(np.uint8(a>123))
        boxes.append(box)
        x,y,width,height=box
        crop=np.s_[max(0,y-4):y+height+4,max(0,x-4):x+width+4]
        cv.imwrite(str(temp/f'{i}.png'),np.hstack([a[crop],g[crop]]),[cv.IMWRITE_PNG_COMPRESSION,1])
    if key=='sleeve':cap.release()
    print(key,'bounds',np.percentile(boxes,[1,50,99],axis=0))
    pose=meta['pose'][start:end]
    mat,center,side=stage(boxes,side)
    track=landmarks(pose,mat)
    if key=='sleeve':
        track=smooth(track,2.4)
    params=measurements(track)
    fit='turn' if key in ('sleeve','skirt','spin','fan') else 'flight'
    points=dress_points(fit,params,track)
    marks=np.zeros((len(seq),6,3),np.float32)
    marks[:,:4]=points
    travel=smooth((center-np.median(center))/side,5)*.71
    marks[:,5,0]=.25*np.tanh(travel*4)
    marks[:,5,1]=mat[:,0,2]/N
    marks[:,5,2]=marks[:,5,1]+w/side
    raw=pose[:,[0,11,12,13,14,15,16,23,24,25,26,27,28]].copy()
    for joints in raw.transpose(1,0,2):
        ok=(joints[:,3]>.35)
        for col in joints.T[:3]:
            col[:]=np.interp(np.arange(len(ok)),np.flatnonzero(ok),col[ok])
    joints=smooth(raw[:,:,:3],2.)/side[:,None,None]
    joints[:,:,:2]+=mat[:,:,2][:,None,:]/N
    joints[:,:,2]=np.clip(-joints[:,:,2],-.22,.22)
    y,x=np.mgrid[:N,:N].astype('float32')
    solver=cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_FAST)
    solver.setFinestScale(1)
    tiles=[]
    def sample(k):
        i=seq[k]
        a,g=np.hsplit(cv.imread(str(temp/f'{i}.png'),0),2)
        sx,sy=tailoring(fit,params[k],x,y)
        m=mat[k]
        left,top=boxes[k][:2]
        maps=cv.convertMaps((sx-m[0,2])/m[0,0]-max(0,left-4),
                            (sy-m[1,2])/m[1,1]-max(0,top-4),cv.CV_16SC2)
        def shrink(v):
            return cv.remap(cv.GaussianBlur(v,(5,5),.91),*maps,cv.INTER_LINEAR)
        alpha=shrink(a)
        gray=shrink(g)
        field=distance(alpha)
        # 足尖接触位置和两只手的发光源一起记录，遮挡时将光源留在实际轮廓内。
        yy,xx=np.where(field>44)
        foot=yy.max()
        marks[k,4,:2]=np.array([np.median(xx[yy>foot-5]),foot])/N
        for j,pos in enumerate(marks[k,:2]):
            if key=='sleeve':
                # 手腕被长袖遮住时，以两侧最外层的袖口为丝线起点。
                reach=(xx-marks[k,3,0]*N)*(1 if j else -1)
                score=reach-np.maximum(yy-N*.54,0)*.82
                cuff=score>score.max()-8
                pos[:2]=np.array([np.median(xx[cuff]),np.median(yy[cuff])])/N
                pos[2]=0
            u,v=pos[:2]*N
            if 0<=u<N and 0<=v<N and field[int(v),int(u)]>=40:continue
            nearest=np.argmin((xx-u)**2+(yy-v)**2)
            pos[:2]=np.array([xx[nearest],yy[nearest]])/N
        guide=np.uint8(alpha*(.58+gray.astype('float32')/610))
        tone=cv.resize(gray,(Q,Q),interpolation=cv.INTER_AREA)
        return field,guide,tone,depth(joints[k])
    path=dest/(key+'.bin.gz')
    field,guide,tone,z=sample(0)
    with gzip.GzipFile(str(path),'wb',compresslevel=5,mtime=0) as f:
        f.write(np.array([len(seq),meta['fps'],N,Q,marks.shape[1]],'<f4').tobytes())
        for k in range(len(seq)):
            following=sample(k+1) if k+1<len(seq) else (field,guide,tone,z)
            flow=solver.calc(guide,following[1],None)
            flow=cv.resize(flow,(Q,Q),interpolation=cv.INTER_AREA)
            volume=np.zeros((Q,Q,4),np.uint8)
            volume[:,:,:2]=np.uint8(np.clip(np.rint(flow*4)+128,0,255))
            volume[:,:,2]=tone//8*8
            volume[:,:,3]=z//4*4
            area=cv.resize(field,(Q,Q),interpolation=cv.INTER_AREA)
            volume[cv.dilate(area,np.ones((3,3),np.uint8))==0]=(128,128,0,128)
            f.write(field.tobytes())
            f.write(volume.tobytes())
            if k%int(len(seq)/24)==0 and len(tiles)<24:
                tile=cv.cvtColor(np.minimum(field.astype('int32')*3,255).astype('uint8'),cv.COLOR_GRAY2BGR)
                for pos in marks[k,:2]:cv.circle(tile,tuple(np.int32(pos[:2]*N)),4,(0,215,255),-1)
                cv.putText(tile,str(k),(4,18),0,.5,(255,255,255))
                tiles.append(cv.resize(tile,(170,170)))
            field,guide,tone,z=following
        marks[:,:2]=smooth(marks[:,:2],1.85 if key=='sleeve' else .83)
        marks[:,4]=smooth(marks[:,4],1.5)
        f.write(marks.tobytes())
    cv.imwrite(str(temp.parent/(key+'-sheet.jpg')),np.vstack([np.hstack(tiles[i:i+6]) for i in range(0,24,6)]))
    print(path,path.stat().st_size)

for name in sys.argv[2:] or clips:prepare(name)
