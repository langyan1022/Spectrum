"""Export exterior meshes from the EEVEE v03 master in their authored reference pose."""
from pathlib import Path
import bpy, json, numpy as np, sys

def read_exterior(output):
    s = bpy.context.scene
    s.frame_set(1)
    dg = bpy.context.evaluated_depsgraph_get()
    src, manifest = {}, []
    for obj in s.objects:
        if obj.hide_render or obj.type != 'MESH' or 'J20C_' not in obj.name:
            continue
        key = obj.name.split('J20C_')[-1].split('_')[0]
        if not key.isnumeric():
            continue
        i = int(key)
        if not (1<=i<=156 or 2090<=i<=2965 or 3008<=i<=3030 or 3115<=i<=3152
                or 3426<=i<=3449 or i in (3235,3313,3392,3406,3889,3925,4129,4165) ):
            continue
        if obj.name.startswith("EDIT_"):
            continue
        ob = obj.evaluated_get(dg)
        m = ob.to_mesh()
        try:
            if not m.vertices:
                continue
            p = np.empty(len(m.vertices)*3,np.float32)
            m.vertices.foreach_get('co',p)
            matrix = np.array(ob.matrix_world)
            p = p.reshape(-1,3) @ matrix[:3,:3].T + matrix[:3,3]
            verts = np.column_stack((-p[:,0],p[:,2],p[:,1])).astype(np.float32)
            m.calc_loop_triangles()
            tri = np.empty(len(m.loop_triangles)*3,np.int32)
            m.loop_triangles.foreach_get('vertices',tri)
            edge = np.empty(len(m.edges)*2,np.int32)
            m.edges.foreach_get('vertices',edge)
            mat = np.empty(len(m.loop_triangles),np.int32)
            m.loop_triangles.foreach_get('material_index',mat)
            uid = str(len(manifest))
            for k,arr in [('p',verts),('f',tri.reshape(-1,3)),('e',edge.reshape(-1,2)),('m',mat)]:
                src[k+uid]=arr
            manifest.append(dict(id=i,key=uid,name=obj.name,n=len(verts),f=len(tri)//3,
                lo=verts.min(0).round(4).tolist(),hi=verts.max(0).round(4).tolist(),
                mat=[x.name if x else '' for x in m.materials],
                pose=matrix.tolist(),collection=[c.name for c in obj.users_collection]))
        finally:
            ob.to_mesh_clear()
    np.savez(output,**src)
    output.with_suffix('.json').write_text(json.dumps(manifest,ensure_ascii=False),encoding='utf-8')
    print('saved',len(manifest),sum(r['n'] for r in manifest),len(set(r['id'] for r in manifest)))

if __name__=='__main__':
    read_exterior(Path(sys.argv[-1]))
