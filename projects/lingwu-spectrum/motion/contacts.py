import json

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.signal import find_peaks

from mattes import project, names, sources


def trace(index):
    key = names[index]
    directory = project/'.review'/key
    cap = cv.VideoCapture(str(sources[index]))
    fps = cap.get(cv.CAP_PROP_FPS)
    cap.release()
    energy = np.load(directory/'areas.npy')
    # 以裙边和鞋尖实际接触水面的区域作为涟漪的中心。
    count = 3 if key=='trio' else 2
    points = []
    for i in range(len(energy)):
        if energy[i]<.03:
            points.append(points[-1])
            continue
        matte=cv.imread(str(directory/f'{i:05}.png'),cv.IMREAD_GRAYSCALE)
        h,w=matte.shape
        silhouette = cv.morphologyEx(np.uint8(matte>110),cv.MORPH_OPEN,np.ones((3,3),np.uint8))
        y,x=np.nonzero(silhouette)
        split = list(np.linspace(0,w,count+1,dtype=int)) if count==3 else [0,int(np.median(x)),w]
        feet = []
        for a,b in zip(split,split[1:]):
            zone = silhouette[:,a:b]
            low = np.flatnonzero(zone.sum(axis=1)>2)
            if not len(low):
                feet.append(((a+b)/(2*w),0.))
                continue
            last = low[-1]
            base = zone[max(0,last-5):last+1]
            feet.append(((a+np.nonzero(base)[1].mean())/w,last/h))
        points.append(feet)
    positions = gaussian_filter1d(median_filter(np.asarray(points),size=(3,1,1)),fps*.045,axis=0)
    if count==3:
        base=gaussian_filter1d(positions,2.6,axis=0)
        path=project/'media'/'trio-feet.json'
        path.write_text(json.dumps(np.round(base.reshape((-1,6)),4).tolist(),separators=(',',':')),encoding='utf-8')
    events=[]
    for side in range(count):
        x,y = positions[:,side,:].T
        reach = y>np.max(positions[:,:,1],axis=1)-(.17 if count==3 else .06)
        speed = np.gradient(x)*fps
        downward = np.gradient(y)*fps
        weight = (np.abs(speed)*.68+np.maximum(downward,0))*reach
        weight = gaussian_filter1d(weight,fps*.05)
        peaks,_=find_peaks(weight,distance=round(fps*.34),height=.079)
        for start in peaks:
            at=min(int(start+fps*.084),len(x)-1)
            if reach[at]:
                events.append([at,round(x[at],4),round(y[at],4),round(float(np.clip(weight[start],.16,1.)),3)])
    events.sort()
    print(key,len(events))
    return events


if __name__=='__main__':
    cv.setNumThreads(1)
    result={name:trace(i) for i,name in enumerate(names)}
    (project/'media'/'contacts.json').write_text(json.dumps(result,separators=(',',':')),encoding='utf-8')
