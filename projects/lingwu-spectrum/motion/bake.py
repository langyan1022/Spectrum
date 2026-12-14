import json
import subprocess
import sys
import time

import cv2 as cv
import imageio_ffmpeg
import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d, median_filter

from mattes import names, project, sources


def find_contour(mask):
    pixels = (mask > 112).astype(np.uint8)
    size = np.array(pixels.shape[::-1])
    total, groups, stats, _ = cv.connectedComponentsWithStats(pixels)
    visible = np.flatnonzero(stats[1:,4] > pixels.size * .001) + 1
    assert len(visible), '没有识别到舞者'
    bounds = stats[visible]
    lo = bounds[:,:2].min(axis=0)
    hi = (bounds[:,:2] + bounds[:,2:4]).max(axis=0)
    shape = np.isin(groups,visible)
    center = np.nonzero(shape)[1].mean()/size[0]
    y, x = np.nonzero(shape)
    # 从肩部到裙摆上方的外轮廓发出光带，速度和朝向另外来自逐像素光流。
    ok = y < lo[1] + (hi[1]-lo[1])*.69
    x, y = x[ok], y[ok]
    anchors = []
    for side in (-1,1):
        score = x*side - y*.115
        portion = score > score.max()-max(2,(hi[1]-lo[1])*.024)
        anchors.extend([x[portion].mean()/size[0],y[portion].mean()/size[1]])
    return [center,lo[1]/size[1],hi[1]/size[1],*anchors]


def choreography(rows, fps, index):
    data = np.array(rows)
    center, top, foot = data.T[:3]
    details = gaussian_filter1d(median_filter(data[:,3:],size=(3,1)),fps*.048,axis=0,mode='nearest')
    center = gaussian_filter1d(center, fps*1.3,mode='nearest')
    if index == 1:
        center[:] = .5
        height = gaussian_filter1d(maximum_filter1d(foot-top,int(fps*.48)),fps*.24)
        baseline = gaussian_filter1d(foot,fps*.14)
        scale = .686 / np.maximum(.424, height)
    else:
        baseline = np.full_like(center,.99 if index == 0 else .965)
        scale = np.full_like(center,.709 if index == 0 else .736)
    return np.round(np.column_stack([center,baseline,scale,details]),5).tolist()


def encode(idx):
    key = names[idx]
    folder = project/'.review'/key
    cap = cv.VideoCapture(str(sources[idx]), cv.CAP_FFMPEG, [cv.CAP_PROP_N_THREADS, 2])
    assert cap.isOpened()
    fps = cap.get(cv.CAP_PROP_FPS)
    total = int(cap.get(cv.CAP_PROP_FRAME_COUNT))
    aspect = cap.get(cv.CAP_PROP_FRAME_WIDTH)/cap.get(cv.CAP_PROP_FRAME_HEIGHT)
    # 紫罗扇在 6491 帧起切到平台片尾。音轨连续，保留其完整时长供收势化星。
    performance = {'fan':6491}.get(key,total)
    w,h = [(1120,640),(576,1024),(1120,640)][idx]
    dest = project/'media'
    dest.mkdir(exist_ok=True)
    output = dest/f'{key}.mp4'
    command = [imageio_ffmpeg.get_ffmpeg_exe(), '-v','error','-y','-f','rawvideo','-pix_fmt','gray',
               '-video_size',f'{2*w}x{h*5//4}','-framerate',str(fps),'-i','pipe:0','-i',str(sources[idx]),
               '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-c:v','libx264','-pix_fmt','yuv420p',
               '-threads','3','-preset','veryfast','-crf','18','-g',str(int(fps*2)),
               '-vf','scale=in_range=full:out_range=tv','-fps_mode','passthrough',
               *(['-c:a','aac','-b:a','160k'] if idx==0 else ['-c:a','copy']),
               '-movflags','+faststart',str(output)]
    start = time.monotonic()
    rows = []
    previous = None
    frame = np.zeros((h*5//4,2*w),np.uint8)
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for i in range(total):
            ready = (folder/f'{i+1:05}.png') if i+1<total else folder/'areas.npy'
            while not ready.exists():
                time.sleep(.25)
            mask = cv.imread(str(folder/f'{i:05}.png'),cv.IMREAD_GRAYSCALE)
            assert mask is not None,(key,i)
            ok, bgr = cap.read()
            assert ok,(key,i)
            if i>=performance:
                rows.append(rows[-1])
                frame[h:,:w//2] = 128
                encoder.stdin.write(frame)
                continue
            rows.append(find_contour(mask))
            source = cv.cvtColor(cv.resize(bgr,(w,h),interpolation=cv.INTER_LINEAR),cv.COLOR_BGR2GRAY)
            alpha = cv.resize(mask,(w,h),interpolation=cv.INTER_LINEAR)
            # 两幅等大的灰度图存储透明度和衣纹，下方窄带存储横向、纵向位移。
            alpha = cv.GaussianBlur(alpha,(5,5),.95)
            silk = cv.multiply(source,alpha,scale=1/255)
            field = cv.resize(cv.addWeighted(silk,.74,alpha,.26,0),(w//4,h//4),interpolation=cv.INTER_AREA)
            if previous is None:
                previous = field
            flow = cv.calcOpticalFlowFarneback(field,previous,None,.5,3,13,2,5,1.1,0)
            flow = cv.GaussianBlur(flow,(5,5),1.35)
            motion = np.clip(128-flow*10,0,255).astype(np.uint8)
            frame[:h,:w] = alpha
            frame[:h,w:] = silk
            frame[h:,:w//2] = np.hstack(cv.split(motion))
            encoder.stdin.write(frame)
            previous = field
            if i%450==0 or i+1==total:
                print(key,i+1,total,'耗时',round(time.monotonic()-start,1))
        encoder.stdin.close()
        assert encoder.wait()==0
    cap.release()
    if key=='fan':
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-y','-i',str(output),'-vn',
                       '-c:a','copy','-movflags','faststart',str(dest/'theme.m4a')],check=True,encoding='utf-8')
    data = dict(fps=fps, count=total, performance=performance, aspect=aspect, width=w, height=h, cues=choreography(rows,fps,idx))
    (dest/f'{key}.json').write_text(json.dumps(data,separators=(',',':')), encoding='utf-8')
    print(key, total, '帧', round(output.stat().st_size/1048576,2),'MiB')


if __name__ == '__main__':
    cv.setNumThreads(1)
    for value in sys.argv[1:]:
        encode(int(value))
