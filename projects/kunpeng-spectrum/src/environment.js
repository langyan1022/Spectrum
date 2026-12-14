import * as T from 'three'
import {shader,seeds} from './light.js'
import fleck from './fleck.frag?raw'
import shoal from './shoal.vert?raw'
import dust from './dust.vert?raw'

const shimmer=`
in vec3 color;
in vec2 local;
out vec4 rgba;
void main(){
  float u=local.x;
  float y=abs(local.y);
  float ray=hill(local.y,.18);
  float glitter=hill(u-.137,.057)*hill(y-.312,.23);
  rgba=vec4(color*(.22+.32*y+.58*ray+1.79*glitter),1.);
}`
export function environment(scene,root,U,lite){
  for(const [layer,total] of [23400,41600,36900,39000].entries()){
    const field=new T.Points(seeds(lite?total/2:total,33+layer),shader(dust,fleck,{...U,layer:{value:layer}}))
    field.frustumCulled=false
    field.renderOrder=4
    if(layer===1)root.add(field)
    else scene.add(field)
  }
  const geo=new T.InstancedBufferGeometry()
  const model=new T.PlaneGeometry(1,1,14,2)
  geo.setAttribute('position',model.attributes.position)
  geo.setAttribute('uv',model.attributes.uv)
  geo.setIndex(model.index)
  const random=seeds(lite?320:628,61).attributes.aSeed
  geo.setAttribute('aSeed',new T.InstancedBufferAttribute(random.array,4))
  geo.instanceCount=random.count
  const fish=new T.Mesh(geo,shader(shoal,shimmer,U))
  fish.frustumCulled=false
  fish.renderOrder=2
  scene.add(fish)
}
