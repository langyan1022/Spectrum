import * as T from 'three'
import {geometry,points} from './engine.js'
import {randomSource} from './random.js'

// 依次从裙摆、腰间和指尖取样，以高度为序，把光点送到下一段舞姿的衣缘。
function gather(clip,frame,attribute,salt){
  const {channels,size,bytes,stride}=clip
  const random=randomSource(salt)
  const offset=Math.floor(frame)*stride
  const list=[]
  for(let k=0;k<size*size;k++){
    const i=offset+k*channels
    const d=channels===1?bytes[i]:Math.max(bytes[i],bytes[i+1])
    if(d>=32&&(d<=59||random()<.28))list.push(k)
  }
  for(let j=0;j<attribute.count;j++){
    const pixel=list[Math.floor((j+random())*list.length/attribute.count)]
    const x=(pixel%size+random())/size,y=(Math.floor(pixel/size)+random())/size
    attribute.setXYZW(j,x-.5,.5-y,(random()-.5)*.052,random())
  }
  attribute.needsUpdate=true
}

export function passage(mount,u,clips){
  const n=22800
  const field=geometry({aSeed:[new Float32Array(n*4),4],target:[new Float32Array(n*4),4]})
  const fraction={value:0},origin={value:new T.Matrix4()}
  const stars=points(mount,field,{...u,fraction,origin},`
    in vec4 target;
    uniform mat4 origin;
    uniform float fraction;
    void main(){
      float id=aSeed.w;
      float t=smoothstep(0.,1.,sat((fraction-(target.w-.5)*.21-.16*aSeed.y)));
      float spin=sin(t*PI);
      float r=hash(id*38.);
      float a=6.283185*(aSeed.y+id*.19+1.3*t)+step(.5,id)*PI;
      float radius=.61+.4*target.w+.49*pow(r,7.);
      vec3 path=vec3(cos(a)*radius,sin(2.*a+t)*.29+.062+(.64*target.w-.3)+.46*aSeed.y,
        radius*sin(a)*.79);
      vec3 start=(origin*vec4(aSeed.xyz,1.)).xyz;
      vec3 end=(modelViewMatrix*vec4(target.xyz,1.)).xyz;
      vec3 mid=(modelViewMatrix*vec4(path/1.87,1.)).xyz;
      vec3 p=mix(mix(start,end,t),mid,spin);
      gl_Position=projectionMatrix*vec4(p,1.);
      float h=level(r*63.);
      float shine=pow(.5+.5*sin(id*84.+time*8.),8.);
      gl_PointSize=clamp(pixels*(1.65+.78*id+shine*7.*pow(r,5.))*4.8/gl_Position.w,1.,25.);
      float envelope=smoothstep(.025,.39,fraction)*(1.-smoothstep(.58,.96,fraction));
      vec3 c=mix(mix(amber,ivory,target.w),mix(ice,jade,target.w),step(.5,id));
      glow=c*envelope*spin*(.34+.67*h+shine);
    }`)
  stars.visible=false
  return (state,lead,camera)=>{
    const active=state.handover
    if(!active){stars.visible=false;return}
    if(!stars.visible){
      gather(clips[state.dance],state.frame,field.attributes.aSeed,312)
      gather(clips[active.next],active.frame,field.attributes.target,538)
      lead.updateWorldMatrix(true,false)
      camera.updateMatrixWorld()
      origin.value.multiplyMatrices(camera.matrixWorldInverse,lead.matrixWorld)
      stars.visible=true
    }
    fraction.value=active.t
  }
}
