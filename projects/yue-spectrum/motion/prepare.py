import json
from pathlib import Path
import ezc3d
import numpy as np
from scipy.ndimage import gaussian_filter1d

folder=Path(__file__).resolve().parent
source=folder.parent/'.review'

def extract(name,begin,end,angle):
    c=ezc3d.c3d(str(source/(name+'.c3d')))
    labels=[item.split(':')[-1] for item in c['parameters']['POINT']['LABELS']['value']]
    fps=int(c['header']['points']['frame_rate'])
    positions=c['data']['points'][:3].transpose(2,1,0)
    # 根据肩膀朝向调整拍摄方向。场地坐标为毫米，网页使用 Y 轴向上。
    a=np.deg2rad(angle)
    basis=np.array([[np.cos(a),np.sin(a),0],[0,0,1],[np.sin(a),-np.cos(a),0]])
    def point(key):
        p=positions[:,labels.index(key)]
        t=np.arange(len(p))
        ok=np.isfinite(p).all(axis=1)
        if not ok.all():
            p=np.stack([np.interp(t,t[ok],x[ok]) for x in p.T],axis=1)
        smooth=gaussian_filter1d(p,fps*.028,axis=0)
        return smooth[round(begin*fps):round(end*fps):fps//30] @ basis.T
    def avg(*keys):
        return np.mean([point(k) for k in keys],axis=0)
    def unit(p):
        return p/np.linalg.norm(p,axis=1,keepdims=True)
    waist=avg('LFWT','RFWT','LBWT','RBWT')
    shoulders=avg('LSHO','RSHO')
    crown=avg('LFHD','RFHD','LBHD','RBHD')
    length=np.median(np.linalg.norm(shoulders-waist,axis=1))
    height=np.percentile(crown[:,1],91)
    axis=unit(avg('LFWT','LBWT')-avg('RFWT','RBWT'))
    hip=waist-(shoulders-waist)*.138
    root=hip*1593/height
    root[:,[0,2]]-=np.mean(root[:,[0,2]],axis=0)
    # 保留小步的移动距离，长距离滑行与镜头追随共用一部分位移。
    for i in [0,2]:
        root[:,i]-=.78*gaussian_filter1d(root[:,i],26)
    root[:,1]+=882-np.percentile(root[:,1],64)
    bones=[root,axis*1000,unit(shoulders-hip)*1000,unit(point('LSHO')-point('RSHO'))*1000,
           unit(avg('LFHD','LBHD')-avg('RFHD','RBHD'))*1000,
           unit(avg('LFHD','RFHD')-avg('LBHD','RBHD'))*1000]
    for side in ['R','L']:
        def joint(key):
            return point(side+key)
        shoulder=shoulders+.894*(joint('SHO')-shoulders)-unit(shoulders-hip)*25
        elbow=joint('ELB')
        wrist=(joint('WRA')+joint('WRB'))*.5
        upper=hip+axis*(.179*length*(1 if side=='L' else -1))
        knee=joint('KNE')
        ankle=joint('ANK')
        toe=joint('TOE')
        directions=[elbow-shoulder,wrist-elbow,joint('FIN')-wrist,knee-upper,ankle-knee,toe-ankle]
        bones.extend(unit(p)*1000 for p in directions)
    data=np.concatenate(bones,axis=1)
    assert np.isfinite(data).all()
    print(name,len(data),root.min(axis=0).round(),root.max(axis=0).round())
    return data.round().astype(int).tolist()

clips={
    'turn':extract('05_02',2.74,8.17,83),
    'leap':extract('05_18',9.75,14.31,-82),
    'reach':extract('05_12',8.72,11.27,-56),
    'flower':extract('94_03',15.18,25.53,-80),
    'hands':extract('94_03',7.8,14.74,-80),
    'glide':extract('90_32',2.4,6.,-38),
    'step':extract('60_10',3.64,7.93,2),
    'spin':extract('60_10',8.31,12.4,-4),
}
(folder/'phrases.json').write_text(json.dumps(clips,separators=(',',':')),encoding='utf-8')
