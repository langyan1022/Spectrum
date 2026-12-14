import * as T from 'three'
import {shader,seeds} from './light.js'
import dust from './dust.vert?raw'
import fleck from './fleck.frag?raw'
import seal from './seal.frag?raw'
import river from './river.glsl?raw'
import stream from './stream.vert?raw'
import streamLight from './stream.frag?raw'
import fringe from './tassel.vert?raw'

const sealVertex=`
in vec3 position;
uniform int layer;
out vec2 local;
void main(){
  vec3 p;
  if(layer==0){
    local=position.xy*1.48;
    p=vec3(local.x,-.997,local.y);
    p.xz*=1.+.09*bass+.16*light-.14*focus;
    p.x*=narrow;
  }else{
    local=position.xy*1.14;
    p=vec3(local*(.638+.11*ring+.036*charge-.113*focus),-.8);
    p.y+=.075;
    p.x*=mix(narrow,1.,.6);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

const silk=`
in vec3 dye;
out vec4 rgba;
void main(){
  rgba=vec4(dye*(.95+.21*air+.21*light),1.);
}`

export function realm(root,center,U,lite){
  function add(object,parent=root){
    object.frustumCulled=false
    parent.add(object)
  }
  const plane=new T.PlaneGeometry(2,2)
  for(let layer=0;layer<2;layer++){
    add(new T.Mesh(plane,shader(sealVertex,seal,{...U,layer:{value:layer}})))
  }
  const tassel=new T.InstancedBufferGeometry()
  const thread=new T.PlaneGeometry(1,1,156,2)
  tassel.setAttribute('position',thread.attributes.position)
  tassel.setAttribute('uv',thread.attributes.uv)
  tassel.setIndex(thread.index)
  tassel.instanceCount=48
  add(new T.Mesh(tassel,shader(fringe,silk,U,{transparent:false,depthWrite:true,blending:T.NoBlending})),center)
  for(const [layer,n] of [9500,54000,32000,38000].entries()){
    add(new T.Points(seeds(lite?n/2:n,83+layer),shader(river+dust,fleck,{...U,layer:{value:layer}})))
  }
  const tiny=new T.InstancedBufferGeometry()
  const grain=seeds(lite?880:1760,673).attributes.aSeed
  tiny.setAttribute('position',plane.attributes.position)
  tiny.setIndex(plane.index)
  tiny.setAttribute('aSeed',new T.InstancedBufferAttribute(grain.array,4))
  tiny.instanceCount=grain.count
  add(new T.Mesh(tiny,shader(river+stream,streamLight,U)))
}
