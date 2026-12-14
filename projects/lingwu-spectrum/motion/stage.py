from pathlib import Path
import json
import subprocess
import sys

import cv2 as cv
import imageio_ffmpeg
import numpy as np


media = Path(__file__).resolve().parents[1] / 'media'
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()


def load(name):
    return json.loads((media / (name + '.json')).read_text(encoding='utf-8'))


def pack(key):
    # 舞台纹理由剪影、简化衣纹和光流组成。用剪影亮度替代头部的衣纹通道。
    meta = load(key)
    centers = load(key + '-center')
    w, h, fps = meta['width'], meta['height'], meta['fps']
    count = meta['count']
    assert len(centers) == count
    width, height = 2*w, h*5//4
    dest = media / 'stage'
    dest.mkdir(exist_ok=True)
    output = dest / (key + '.mp4')
    source = [ffmpeg, '-v','error','-threads','3','-i',str(media/(key+'.mp4')),
              '-map','0:v:0','-an','-f','rawvideo','-pix_fmt','gray','pipe:1']
    encode = [ffmpeg, '-v','error','-y','-f','rawvideo','-pix_fmt','gray',
              '-video_size',f'{width}x{height}','-framerate',str(fps),'-i','pipe:0',
              '-map_metadata','-1','-an','-c:v','libx264','-threads','5','-preset','fast',
              '-crf','19','-g',str(round(fps*1.5)),'-vf','scale=in_range=full:out_range=tv',
              '-pix_fmt','yuv420p','-movflags','+faststart',str(output)]
    radius = int(h * (.115 if key=='trio' else .144))
    y,x = np.ogrid[-radius:radius+1,-radius:radius+1]
    ramp = np.clip((np.hypot(x,y)/radius-.84)/.16,0,1).astype(np.float32)
    with subprocess.Popen(source,stdout=subprocess.PIPE) as reader, subprocess.Popen(encode,stdin=subprocess.PIPE) as writer:
        for n,heads in enumerate(centers):
            buf = reader.stdout.read(width*height)
            if len(buf)!=width*height:
                raise ValueError(f'{key} 第 {n} 帧数据不完整')
            frame = np.frombuffer(buf,dtype=np.uint8).reshape(height,width).copy()
            alpha, silk = frame[:h,:w], frame[:h,w:]
            cloth = cv.resize(silk,(w//3,h//3),interpolation=cv.INTER_AREA)
            cv.resize(cloth,(w,h),dst=silk,interpolation=cv.INTER_LINEAR)
            for nx,ny in zip(heads[::2],heads[1::2]):
                cx,cy = round(nx*w),round(ny*h)
                x0,y0 = max(0,cx-radius),max(0,cy-radius)
                x1,y1 = min(w,cx+radius+1),min(h,cy+radius+1)
                blend = ramp[y0-cy+radius:y1-cy+radius,x0-cx+radius:x1-cx+radius]
                mask = alpha[y0:y1,x0:x1]
                patch = silk[y0:y1,x0:x1]
                patch[:] = patch*blend+mask*(.395*(1-blend))
            writer.stdin.write(frame)
            if not (n+1)%1200:
                print(key,n+1,count)
        writer.stdin.close()
        if reader.wait() or writer.wait():
            raise RuntimeError('生成舞台纹理失败')
    print(key,count,'帧',output.stat().st_size,'字节')


if __name__=='__main__':
    cv.setNumThreads(1)
    for key in sys.argv[1:] or ['fox','trio','fan']:
        pack(key)
