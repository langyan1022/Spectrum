import sys
import time
from pathlib import Path
import numpy as np
import onnxruntime as ort
import mediapipe as mp
import cv2 as cv

work=Path(__file__).resolve().parents[1]/'.review'
cv.setNumThreads(3)
options=ort.SessionOptions()
options.intra_op_num_threads=6
options.inter_op_num_threads=1
net=ort.InferenceSession(str(work/'human.onnx'),sess_options=options,providers=['CPUExecutionProvider'])
settings=mp.tasks.vision.PoseLandmarkerOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path=str(work/'dance.task')),
    running_mode=mp.tasks.vision.RunningMode.VIDEO,min_pose_detection_confidence=.32,
    min_pose_presence_confidence=.34,min_tracking_confidence=.4)

def extract(item):
    source=work/f'source-{item}.mp4'
    video=cv.VideoCapture(str(source))
    assert video.isOpened(),source
    fps=video.get(cv.CAP_PROP_FPS)
    total=int(video.get(cv.CAP_PROP_FRAME_COUNT))
    w,h=int(video.get(cv.CAP_PROP_FRAME_WIDTH)),int(video.get(cv.CAP_PROP_FRAME_HEIGHT))
    print(item,total,fps,(w,h))
    width,height=(576,1024) if w<h else (1344,756)
    dest=work/item
    dest.mkdir(exist_ok=True)
    memory=[np.zeros((1,1,1,1),np.float32) for _ in range(4)]
    scale=np.array([.5],dtype='float32')
    pos=[]
    start=time.time()
    with mp.tasks.vision.PoseLandmarker.create_from_options(settings) as model:
        for j in range(total):
            ok,frame=video.read()
            if not ok: break
            frame=cv.resize(frame,(width,height),interpolation=cv.INTER_AREA)
            rgb=cv.cvtColor(frame,cv.COLOR_BGR2RGB)
            input_rgb=np.transpose(rgb.astype('float32')/255.,(2,0,1))[None]
            _,matte,*memory=net.run(None,dict(zip(('src','r1i','r2i','r3i','r4i','downsample_ratio'),(input_rgb,*memory,scale))))
            alpha=np.uint8(np.clip(matte[0,0]*255,0,255))
            image=mp.Image(image_format=mp.ImageFormat.SRGB,data=rgb)
            capture=model.detect_for_video(image,round(j*1000/fps))
            pose=np.full((33,4),np.nan)
            if capture.pose_landmarks:
                pose=np.array([(v.x*width,v.y*height,v.z*width,v.visibility) for v in capture.pose_landmarks[0]])
            pos.append(pose)
            gray=cv.cvtColor(frame,cv.COLOR_BGR2GRAY)
            cv.imwrite(str(dest/f'{j}.png'),np.hstack([alpha,gray]),[cv.IMWRITE_PNG_COMPRESSION,1])
            if j%72==0:
                print(item,j,round(time.time()-start,1),'s',round(alpha.sum()/255))
    video.release()
    np.savez(dest/'data.npz',pose=pos,fps=fps,w=width,h=height)
    print('tracked',item,len(pos),'frames',np.isfinite(np.array(pos)[:,0,0]).sum(),'poses')

for key in sys.argv[1:]:
    extract(key)
