import * as T from 'three'
import {shader} from './light.js'
import {spray} from './spray.js'

const flightVertex=`
in vec3 position;
in vec2 props;
out vec2 drop;
void main(){
  vec4 eye=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(5.3*radius*props.x*(1.-.48*reflection)/max(.3,-eye.z),1.5,117.);
  drop=props;
}`
const flightFragment=`
in vec2 drop;
out vec4 rgba;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=length(p);
  if(r>1.)discard;
  vec3 color=mix(spring(variant),vec3(1.,.536,.149),min(1.,drop.y));
  float rim=hill(r-.78,.164);
  float spec=hill(length(p+vec2(.33,.44)),.26);
  float caustic=hill(length(p-vec2(.24,.42)),.31);
  vec3 outColor=color*(.092+.31*rim+.72*caustic)+vec3(1.)*2.74*spec;
  outColor*=1.-smoothstep(.8,1.,r);
  if(drop.y>1.5){
    float profile=hill(r,.085)*2.1+.117*hill(r,.41);
    float beam=hill(p.x,.019)*hill(p.y,.38)+hill(p.x,.59)*hill(p.y,.017);
    outColor=vec3(1.,.613,.245)*(profile+.32*beam)*(.66+accent);
  }
  rgba=vec4(outColor*visible*smoothstep(.76,1.,confluence),0.);
}`
const ringVertex=`
in vec3 position;
in vec4 contact;
out vec2 coord;
out vec2 decay;
void main(){
  coord=position.xy;
  decay=contact.zw;
  vec2 p=contact.xy+coord*(.021+contact.z*.364);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.015,p.y,1.);
}`
const ringFragment=`
in vec2 coord;
in vec2 decay;
out vec4 rgba;
void main(){
  if(reflection>.5)discard;
  float r=length(coord);
  float h=max(.039,fwidth(r)*.53);
  float edge=hill(r-.764,h)+.38*hill(r-.511,h);
  vec3 color=mix(spring(variant),vec3(1.),.32);
  rgba=vec4(color*visible*edge*decay.y*.461*exp(-5.8*decay.x),0.);
}`
export function beads(add,u,index){
  const count=548,sim=spray(817+index)
  const sphere=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const props=new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
  sphere.setAttribute('position',pos)
  sphere.setAttribute('props',props)
  add(new T.Points(sphere,shader(flightVertex,flightFragment,u)))
  const ring=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const marks=new T.InstancedBufferAttribute(new Float32Array(104*4),4).setUsage(T.DynamicDrawUsage)
  ring.setAttribute('contact',marks)
  add(new T.Mesh(ring,shader(ringVertex,ringFragment,u)))
  return (s,p,fresh)=>{
    const {droplets,ripples}=sim(s,p,fresh,u.force.value)
    let total=0
    for(const marker of p.palms){
      marker.toArray(pos.array,total*3)
      props.setXY(total++,.156+.061*s.accent,2)
    }
    for(const d of droplets){
      if(total>=count)break
      d.pos.toArray(pos.array,total*3)
      props.setXY(total++,d.diameter,Number(d.warm))
    }
    sphere.setDrawRange(0,total)
    pos.needsUpdate=props.needsUpdate=true
    ring.instanceCount=ripples.length
    ripples.forEach(({pos,age,power},i)=>marks.setXYZW(i,pos.x,pos.z,age,power))
    marks.needsUpdate=true
  }
}
