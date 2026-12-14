import gzip
import sys
from pathlib import Path
import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter, maximum_filter1d

output=Path(__file__).resolve().parent
work=output.parent/'.review'
N=288
Q=N//4
cv.setNumThreads(3)
clips={
    'fan':('50887',4,622),
    'turn':('43219',4,355),
    'flight':('956',48,500)
}

def isolate(frame):
    h,s,v=cv.split(cv.cvtColor(frame,cv.COLOR_BGR2HSV))
    red=(h<6)|(h>170)
    gold=(h>16)&(h<37)
    silk=(((red|gold)&(s>151))|(s>189)|((h<9)&(s>174)))&(v>52)
    silk=cv.medianBlur(silk.astype('uint8')*255,7)
    return cv.morphologyEx(silk,cv.MORPH_CLOSE,cv.getStructuringElement(cv.MORPH_ELLIPSE,(11,11)))

def distance(mask):
    a=np.uint8(mask>105)
    inside=cv.distanceTransform(a,cv.DIST_L2,5)
    outside=cv.distanceTransform(1-a,cv.DIST_L2,5)
    d=inside-outside+mask.astype('float32')/255.-2*a+.5
    return np.uint8(np.clip(np.rint(40+8*cv.GaussianBlur(d,(3,3),.56)),0,255))

def framing(boxes):
    bounds=np.array(boxes,dtype=float)
    lo=bounds[:,:2]
    hi=bounds[:,2:]
    center=gaussian_filter1d((lo+hi)*.5,22,axis=0)
    extent=np.maximum(hi-center,center-lo).max(axis=1)*2
    side=np.maximum(extent*1.026,1.077*gaussian_filter1d(maximum_filter1d(extent,51),14))
    return np.array([[[N/d,0,N*(.5-x/d)],[0,N/d,N*(.5-y/d)]] for (x,y),d in zip(center,side)])

def landmarks(poses,mat):
    joints=[15,16,0,23,24,11,12]
    pts=poses[:,joints,:3].copy()
    t=np.arange(len(poses))
    for i,point in enumerate(pts.transpose(1,0,2)):
        visible=poses[:,joints[i],3]>.28
        for channel in point.T:
            channel[:]=np.interp(t,t[visible],channel[visible])
    pts[:,3]=pts[:,3:5].mean(axis=1)
    pts[:,4]=pts[:,5:7].mean(axis=1)
    pts=pts[:,:5]
    pts*=mat[:,0,0,None,None]/N
    pts[:,:,:2]+=mat[:,:,2][:,None,:]/N
    # 旋转过程中左右腕可能互换。选择移动距离短、速度连贯的丝带路径。
    for i in range(1,len(pts)):
        target=pts[i-1,:2,:2]
        if i>1:target=target+.62*(target-pts[i-2,:2,:2])
        current=pts[i,:2,:2]
        if np.linalg.norm(target-current[::-1])<np.linalg.norm(target-current):
            pts[i,:2]=pts[i,1::-1]
    pts=gaussian_filter1d(median_filter(pts,size=(3,1,1)),1.15,axis=0)
    pts[:,:,2]=np.clip(-pts[:,:,2],-.24,.24)
    return np.float32(pts)

def measurements(track):
    # 肩、胯连线随身体一起倾斜。沿法线调整衣身，手臂和裙摆边缘保持舒展。
    hips=track[:,3,:2]*N
    spine=gaussian_filter1d(hips-track[:,4,:2]*N,1.6,axis=0)
    lengths=np.linalg.norm(spine,axis=1)
    scale=float(np.median(lengths))
    axis=spine/np.maximum(lengths[:,None],.001)
    size=np.clip(lengths,.74*scale,1.25*scale)
    weight=np.clip(lengths/(.82*scale),0,1)
    return np.column_stack((hips,axis,size,weight)).astype(np.float32)

def tailoring(key,params,x,y):
    cx,cy,dx,dy,size,weight=params
    height=1+((x-cx)*dx+(y-cy)*dy)/size
    width=(x-cx)*dy-(y-cy)*dx
    # 在肩部、腰部和髋部之间平滑过渡，弯腰时减小调整幅度。
    shoulder=.10*np.exp(-((height-.07)/.47)**2)
    waist=.22*np.exp(-((height-.62)/.36)**2)
    hips_fit=.15*np.exp(-((height-1.08)/.49)**2)
    rate=(shoulder+waist+hips_fit)/(1+(width/(.56*size))**4)
    if key!='flight':
        rate+=.079*np.exp(-((height-1.37)/.63)**2)/(1+(width/(.94*size))**4)
    shift=width*rate*weight
    return x+dy*shift,y-dx*shift

def dress_points(key,params,track):
    # 由采样位置反求腕部和头饰的位置，让披帛与发光轮廓同步。
    points=track[:,:4].copy()
    target=points[:,:,:2]*N
    pos=target.copy()
    for _ in range(6):
        origin=tailoring(key,params.T[:,:,None],pos[:,:,0],pos[:,:,1])
        pos+=target-np.stack(origin,axis=-1)
    points[:,:,:2]=pos/N
    return points

def frames(key,item,folder,indices,w,h,mat,params):
    if key=='fan':
        cap=cv.VideoCapture(str(work/f'source-{item}.mp4'))
        cap.set(cv.CAP_PROP_POS_FRAMES,indices.start)
    y,x=np.mgrid[:N,:N].astype(np.float32)
    for i,m,fit in zip(indices,mat.astype(np.float32),params):
        coords=tailoring(key,fit,x,y)
        alpha,gray=np.hsplit(cv.imread(str(folder/f'{i}.png'),0),2)
        # 一次采样完成镜头稳定与衣身调整，为轮廓、绸扇及光流保留相同坐标。
        sampling=cv.convertMaps((coords[0]-m[0,2])/m[0,0],(coords[1]-m[1,2])/m[1,1],cv.CV_16SC2)
        def shrink(data):
            return cv.remap(cv.GaussianBlur(data,(5,5),.85),*sampling,cv.INTER_LINEAR)
        if key=='fan':
            ok,frame=cap.read()
            assert ok
            silk=isolate(cv.resize(frame,(w,h),interpolation=cv.INTER_AREA))
            drape=shrink(silk)
            alpha=cv.bitwise_and(alpha,cv.bitwise_not(silk))
            body=shrink(alpha)
            shape=np.maximum(body,drape)
            dress=distance(drape)
            field=np.stack((distance(body),dress),axis=-1)
        else:
            shape=shrink(alpha)
            field=distance(shape)[:,:,None]
        tone=shrink(gray)
        guide=np.uint8(shape*(.5+tone.astype('float32')/520))
        volume=cv.resize(tone,(Q,Q),interpolation=cv.INTER_AREA)
        yield field,guide,volume
    if key=='fan':cap.release()

def bake(key):
    item,start,stop=clips[key]
    folder=work/item
    meta=np.load(folder/'data.npz')
    w,h=int(meta['w']),int(meta['h'])
    indices=range(start,min(stop,len(meta['pose'])))
    boxes=[]
    for i in indices:
        a=cv.imread(str(folder/f'{i}.png'),0)[:,:w]
        x,y,dx,dy=cv.boundingRect(np.uint8(a>110))
        boxes.append((x,y,x+dx,y+dy))
    print(key,meta['fps'],len(indices),'range',np.min(boxes,axis=0),np.max(boxes,axis=0))
    mat=framing(boxes)
    track=landmarks(meta['pose'][indices],mat)
    params=measurements(track)
    wrists=dress_points(key,params,track)
    solver=cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_FAST)
    solver.setFinestScale(1)
    stream=frames(key,item,folder,indices,w,h,mat,params)
    field,guide,volume=next(stream)
    tiles=[]
    path=output/(key+'.bin.gz')
    with gzip.open(path,'wb',compresslevel=4) as f:
        f.write(np.array([len(indices),meta['fps'],N,Q,field.shape[2]],dtype='<f4').tobytes())
        f.write(wrists.tobytes())
        for k in range(len(indices)):
            after,new_guide,new_volume=next(stream,(field,guide,volume))
            flow=solver.calc(guide,new_guide,None)
            flow=cv.resize(flow,(Q,Q),interpolation=cv.INTER_AREA)
            active=cv.resize(np.max(field,axis=2),(Q,Q),interpolation=cv.INTER_AREA)
            active=cv.dilate(active,np.ones((3,3),np.uint8))>0
            vectors=np.uint8(np.clip(np.rint(flow*4)+128,0,255))
            vectors[~active]=128
            shade=(volume//8)*8
            shade[~active]=0
            f.write(field.tobytes())
            f.write(vectors.tobytes())
            f.write(shade.tobytes())
            if k%int(len(indices)/20)==0 and len(tiles)<20:
                body=np.float32(field[:,:,0])
                silk=np.float32(field[:,:,1]) if key=='fan' else body*0
                rgb=np.uint8(np.clip(np.stack([silk*2+body*.2,silk*1.5+body,body*2],axis=-1),0,255))
                for j,color in enumerate([(0,255,0),(0,0,255),(255,0,255),(245,230,20)]):
                    cv.circle(rgb,tuple(np.int32(wrists[k,j,:2]*N)),4,color,-1)
                cv.putText(rgb,str(k),(5,20),cv.FONT_HERSHEY_SIMPLEX,.54,(195,195,195))
                tiles.append(cv.resize(rgb,(210,210),interpolation=cv.INTER_AREA))
            field,guide,volume=after,new_guide,new_volume
    cv.imwrite(str(work/(key+'-frames.jpg')),np.vstack([np.hstack(tiles[j:j+5]) for j in range(0,20,5)]))
    print('saved',key,path.stat().st_size)

if __name__=='__main__':
    for name in sys.argv[1:] or clips:bake(name)
