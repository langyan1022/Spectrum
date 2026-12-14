import json
import sys

import cv2 as cv
import mediapipe as mp
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter

from mattes import project, names, sources


def positions(idx):
    key=names[idx]
    cap=cv.VideoCapture(str(sources[idx]))
    fps=cap.get(cv.CAP_PROP_FPS)
    count=int(cap.get(cv.CAP_PROP_FRAME_COUNT))
    num=3 if idx==1 else 1
    settings=mp.tasks.vision.PoseLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(project.parent/'feitian-spectrum'/'.review'/'dance.task')),
        running_mode=mp.tasks.vision.RunningMode.VIDEO,num_poses=num,
        min_pose_detection_confidence=.28,min_pose_presence_confidence=.3,min_tracking_confidence=.45)
    points=np.full((count,num,2),np.nan)
    with mp.tasks.vision.PoseLandmarker.create_from_options(settings) as model:
        for i in range(count):
            assert cap.grab()
            if i%(2 if idx==1 else 4):continue
            ok,frame=cap.retrieve()
            assert ok
            rgb=cv.cvtColor(cv.resize(frame,(432,768) if idx==1 else (640,366)),cv.COLOR_BGR2RGB)
            data=mp.Image(image_format=mp.ImageFormat.SRGB,data=rgb)
            result=model.detect_for_video(data,round(i*1000/fps))
            for joints in result.pose_landmarks:
                center=np.mean([[joints[j].x,joints[j].y] for j in [0,7,8]],axis=0)
                lane=int(center[0]*num)
                if 0<=lane<num and 0<center[1]<.62:
                    points[i,lane]=center
    cap.release()
    for k in range(num):
        hit=np.where(np.isfinite(points[:,k,0]))[0]
        print(key,k,len(hit),'间距',np.diff(hit).max())
        for j in (0,1):
            points[:,k,j]=gaussian_filter1d(median_filter(np.interp(np.arange(count),hit,points[hit,k,j]),7),1.7)
    print(key,points.min(axis=0).round(3),points.max(axis=0).round(3))
    dataset=np.round(points.reshape((count,num*2)),5).tolist()
    (project/'media'/f'{key}-center.json').write_text(json.dumps(dataset,separators=(',',':')),encoding='utf-8')


if __name__=='__main__':
    cv.setNumThreads(1)
    for name in sys.argv[1:]:
        positions(int(name))
