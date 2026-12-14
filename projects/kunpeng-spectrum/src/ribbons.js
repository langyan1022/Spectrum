import * as T from 'three'
import {shader} from './light.js'
import shape from './shape.glsl?raw'
import vertex from './ribbons.vert?raw'

// 保存每次振翅时的空间姿态和频谱。转弯时，已经离开羽尖的光丝留在原来的航线上。
export function ribbons(scene,root,U,lite){
  const frames=112,stride=21
  const track=new Float32Array(frames*stride*4)
  const memory=new T.DataTexture(track,stride,frames,T.RGBAFormat,T.FloatType)
  const head={value:0}
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,frames-1,1))
  geometry.instanceCount=64*(lite?1:2)
  const material=shader(shape+vertex,`
    in vec2 path;
    in vec3 hue;
    out vec4 rgba;
    void main(){
      float u=path.x,v=path.y;
      float filaments=hill(v,.53)*.18+hill(v,.081)*.81+hill(abs(v)-.49,.062)*.24;
      float glitter=mist(vec2(u*164.-flow*3.,v*17.));
      rgba=vec4(hue*(filaments+pow(glitter,9.)*1.1)*(.52+.96*glitter),1.);
    }`,{...U,history:{value:memory},head})
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  scene.add(mesh)
  let last=-1
  return s=>{
    mesh.visible=s.morph>.78
    if(!mesh.visible){
      last=-1
      return
    }
    root.updateMatrix()
    if(s.time-last>=1/82||last<0){
      head.value=(head.value+1)%frames
      const offset=head.value*stride*4
      root.matrix.toArray(track,offset)
      track.set([s.arm,s.hand,s.stroke,s.time],offset+16)
      track.set(U.levels.value,offset+20)
      if(last<0){
        const first=track.subarray(offset,offset+stride*4)
        for(let n=0;n<frames;n++)track.set(first,n*stride*4)
      }
      last=s.time
      memory.needsUpdate=true
    }
  }
}
