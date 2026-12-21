"""Pack the EEVEE exterior for WebGL. Run after extract-eevee.py, with NumPy installed."""
import json
import sys
from pathlib import Path
from base64 import b64encode
import numpy as np

# Part numbers identify meshes of J20C_Editable_20261024_Eevee_Final_v03.
# Only the closed flight envelope, panel seams and moving surfaces are kept.
def selection(i):
    if i in (1,2,3,82,94,95,96,97,98,139,154,2316,2640,3889,3925,4129,4165):
        return "hull",.064,37
    if i in (83,84,85,86): return "nose",.034,19
    if i in (126,130,131,132,134,136,141,145,146,147,149,151): return "inlet",.041,29
    if i in (2103,2175): return "glass",.036,45
    if i in (2098,2100,2102): return "rim",.027,28
    if i in (2250,2258,2283,2291): return "wing",.051,21
    if i in (2252,2285): return "flap",.027,29
    if i in (2255,2288): return "aileron",.022,26
    if i in (2270,2303): return "canard",.002,16
    if i in (2274,2307): return "fin",.002,16
    if i in (3014,3025,3116,3118,3126,3134,3142,3151): return "hatch",.047,35
    if i in (2321,2322,2323,2645,2646,2647): return "burner",.06,31
    if 2342<=i<=2501 or 2666<=i<=2825: return "exhaust",.022,45
    if 3426<=i<=3436 or i in (125,135,138,140,150,153,2253,2256,2263,2264,2265,2266,
         2267,2268,2286,2289,2296,2297,2298,2299,2300,2301,2271,2272,2277,2278,
         2279,2304,2305,2310,2311,2312,3016,3017,3027,3028):
        return "seams",.002,0

def simplify(p,faces,edges,step,angle):
    # Weld split normals, then keep boundary and crease edges. Never draw the triangulation.
    _,index=np.unique(np.rint(p/step).astype(np.int32),axis=0,return_inverse=True)
    index=index.reshape(-1)
    pts=np.column_stack([np.bincount(index,weights=c) for c in p.T])/np.bincount(index)[:,None]
    pts=np.rint(pts*512).astype(np.int64)
    if not angle:
        e=np.unique(np.sort(index[edges],axis=1),axis=0)
        return pts,e[e[:,0]!=e[:,1]],np.empty((0,3),int)
    f=index[faces]
    a,b,c=pts[f].transpose(1,0,2)
    normal=np.cross(b-a,c-a)
    norm=np.linalg.norm(normal,axis=1)
    f=f[norm>1]
    normal=normal[norm>1]/norm[norm>1,None]
    _,keep=np.unique(np.sort(f,axis=1),axis=0,return_index=True)
    f=f[keep]
    normal=normal[keep]
    e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1)
    uid=e[:,0]*len(pts)+e[:,1]
    order=np.argsort(uid)
    _,first,count=np.unique(uid[order],return_index=True,return_counts=True)
    lines=e[order[first]]
    na=normal[order[first]%len(f)]
    nb=normal[order[first+count-1]%len(f)]
    sharp=np.abs((na*nb).sum(axis=1))<np.cos(np.deg2rad(angle))
    distance=np.linalg.norm(pts[lines[:,0]]-pts[lines[:,1]],axis=1)
    return pts,lines[((count==1)|sharp)&(distance>19)],f

def pack(src,out):
    raw=np.load(src)
    chunks={}
    for item in json.loads(src.with_suffix('.json').read_text(encoding='utf8')):
        i=item['id']
        opts=selection(i)
        if not opts or item['collection'][0].startswith('EDIT_'):continue
        part,step,angle=opts
        if part=='exhaust' and item['lo'][2]>-8.68:continue
        k=item['key']
        p,f,e=[raw[c+k] for c in 'pfe']
        if part=='glass':
            mat=raw['m'+k]
            rims=simplify(p,f[mat==2],e,.027,36)
            chunks.setdefault('rim',[]).append(rims)
            f=f[mat==0]
        if len(f) or not angle:
            chunks.setdefault(part,[]).append(simplify(p,f,e,step,angle))
    header,payload=[],bytearray()
    for name,items in chunks.items():
        vertices,edges,faces=[],[],[]
        base=0
        for p,e,f in items:
            vertices.append(p)
            edges.append(e+base)
            faces.append(f+base)
            base+=len(p)
        p,e,f=map(np.vstack,(vertices,edges,faces))
        used,idx=np.unique(np.r_[e.ravel(),f.ravel()],return_inverse=True)
        p=p[used]
        assert 0<len(p)<65536 and np.max(np.abs(p))<32768
        assert np.isfinite(p).all() and idx.min()==0 and idx.max()<len(p)
        header.append(['j20c',name,p.size,e.size,f.size])
        payload.extend(p.astype('<i2').tobytes())
        payload.extend(idx.astype('<u2').tobytes())
        print(name,len(p),len(e),len(f),p.min(0)/512,p.max(0)/512)
    assert {'hull','wing','nose','glass','rim','fin','canard','aileron','flap','hatch','seams','exhaust','burner','inlet'}==set(chunks)
    out.write_text(json.dumps({'index':header},separators=(',',':'))+'\n'+b64encode(payload).decode('ascii')+'\n',encoding='utf-8')

if __name__=='__main__':
    pack(Path(sys.argv[1]),Path(sys.argv[2]))
