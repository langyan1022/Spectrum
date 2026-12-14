import json
import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

from mattes import project, names


def limits(key):
    # 只使用剪影高度。群舞中按左中右三位舞者分别计算衣纹的起始范围。
    directory=project/'.review'/key
    meta=json.loads((project/'media'/f'{key}.json').read_text(encoding='utf-8'))
    rows=[]
    for i in range(meta.get('performance',meta['count'])):
        alpha=cv.imread(str(directory/f'{i:05}.png'),cv.IMREAD_GRAYSCALE)
        h,w=alpha.shape
        zones=np.array_split(alpha,3,axis=1) if key=='trio' else [alpha]
        start=[]
        for zone in zones:
            indices=np.nonzero((zone>170).sum(axis=1)>max(4,w*.014))[0]
            if len(indices):
                hi,lo=indices[0],indices[-1]
                cut=(hi+.29*(lo-hi))/h
                start.append(max(.478 if key=='trio' else .29,cut))
            else:
                start.append(.52)
        rows.append(start if key=='trio' else start*3)
    while len(rows)<meta['count']:
        rows.append(rows[-1])
    limit=gaussian_filter1d(maximum_filter1d(rows,9,axis=0),2,axis=0)
    print(key,len(rows),limit.min(),limit.max())
    return limit.round(4).tolist()


if __name__=='__main__':
    cv.setNumThreads(1)
    outline={key:limits(key) for key in names}
    (project/'media'/'outline.json').write_text(json.dumps(outline,separators=(',',':')),encoding='utf-8')
